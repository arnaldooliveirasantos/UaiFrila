// EmailJob.ts - NOVO E-MAIL - SEPARADO dos outros jobs
// Usa: email_historico_disparos + email_status (EM_ESPERA/ENVIADO/FALHA) + email_templates
// Nao mexe em Pagamento / Repasse / Escrow
import { Pool } from 'pg';
import { WorkerLogger, mascararEmail } from './Logger';
import { EmailTemplateRenderer } from './EmailTemplateRenderer';

const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const EMAIL_FROM_PADRAO = process.env.EMAIL_FROM || 'UaiFrila <noreply@uaifrila.com.br>';
const FRONTEND_URL = (process.env.FRONTEND_URL || 'https://hom.uaifrila.com.br').replace(/\/$/, '');
const BATCH = Number(process.env.WORKER_BATCH || 10);
const MAX_TENTATIVAS = Number(process.env.MAX_TENTATIVAS || 3);

let statusMap: Record<string, number> = {};

async function carregarStatus(pool: Pool, log: WorkerLogger) {
  const { rows } = await pool.query(`SELECT id, chave, nome FROM email_status ORDER BY id`);
  statusMap = {};
  for (const r of rows) statusMap[String(r.chave).toUpperCase()] = Number(r.id);
  await log.info('email_status carregado', { status: rows.map((r: any) => `${r.id}=${r.chave}`).join(', ') });
}

async function enviarViaResend(para: string, assunto: string, html: string, remetente?: string | null) {
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY nao configurada');
  const from = remetente || EMAIL_FROM_PADRAO;
  const fromFinal = from.includes('@') && !from.includes('<') ? `UaiFrila <${from}>` : from;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: ctrl.signal,
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromFinal, to: [para], subject: assunto, html }),
    });
    const texto = await res.text();
    if (!res.ok) throw new Error(`Resend HTTP ${res.status}: ${texto.slice(0, 500)}`);
    return texto;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('Timeout 15s - Resend nao respondeu');
    throw e;
  } finally { clearTimeout(t); }
}

function montarVariaveis(row: any): Record<string, any> {
  let dadosObj: any = {};
  if (row.dados_cadastro) {
    if (typeof row.dados_cadastro === 'string') { try { dadosObj = JSON.parse(row.dados_cadastro); } catch { dadosObj = {}; } }
    else if (typeof row.dados_cadastro === 'object') dadosObj = row.dados_cadastro;
  }
  const upper: Record<string, any> = {};
  for (const [k, v] of Object.entries(dadosObj)) upper[String(k).toUpperCase()] = v;
  // Links: se a API nao gravou no dados_cadastro, gera aqui igual ao EmailTemplateRenderer antigo
  const tipo = String(upper['TIPO'] || (String(row.titulo_final || '').toLowerCase().includes('login') ? 'login' : 'cadastro')) as 'cadastro' | 'login';
  const links = EmailTemplateRenderer.gerarLinks(String(row.email_destinatario), String(row.codigo_verificacao || ''), tipo, FRONTEND_URL);
  return {
    CODIGO: row.codigo_verificacao ?? upper['CODIGO'] ?? '',
    CODIGO_VERIFICACAO: row.codigo_verificacao ?? '',
    NOME: upper['NOME'] ?? upper['NOME_USUARIO'] ?? '',
    TEMPO_EXPIRACAO: upper['TEMPO_EXPIRACAO'] ?? upper['TEMPO'] ?? '10',
    LINK_VALIDAR: upper['LINK_VALIDAR'] ?? links.linkValidar,
    LINK_CANCELAR: upper['LINK_CANCELAR'] ?? links.linkCancelar,
    FRONTEND_URL: upper['FRONTEND_URL'] ?? FRONTEND_URL,
    EMAIL: row.email_destinatario ?? '',
  };
}

export async function processarEmails(pool: Pool, log: WorkerLogger) {
  if (Object.keys(statusMap).length === 0) await carregarStatus(pool, log);
  const idPendente = statusMap['EM_ESPERA'];
  const idEnviado = statusMap['ENVIADO'];
  const idFalha = statusMap['FALHA'];
  if (idPendente == null || idEnviado == null || idFalha == null) {
    await log.error('status EM_ESPERA/ENVIADO/FALHA nao encontrados', { statusMap });
    return;
  }
  const { rows } = await pool.query(
    `SELECT h.id, h.email_destinatario, h.titulo_final, h.conteudo_final, h.codigo_verificacao,
            h.tentativas, h.email_remetente, h.expira_em, h.dados_cadastro,
            t.titulo_assunto, t.conteudo_corpo, t.email_remetente AS template_remetente
     FROM email_historico_disparos h
     LEFT JOIN email_templates t ON t.id = h.template_id
     WHERE h.status_id = $1
     ORDER BY h.id ASC LIMIT $2`,
    [idPendente, BATCH]
  );
  await log.info('em_espera encontrados', { qtd: rows.length, tabela: 'email_historico_disparos', status_id_pendente: idPendente });
  for (const row of rows) {
    const vars = montarVariaveis(row);
    let assunto = row.titulo_final || row.titulo_assunto || 'Codigo - UaiFrila';
    let html = row.conteudo_final || row.conteudo_corpo || '';
    // Usa o renderer antigo (que ja limpa {{...}} sobrando) + fallback case-insensitive
    assunto = EmailTemplateRenderer.render(assunto, vars);
    html = EmailTemplateRenderer.render(html, vars);
    // Garante codigo no html se o template nao trouxe
    if (vars.CODIGO && !html.includes(String(vars.CODIGO))) html += `<p>Seu codigo: <b>${vars.CODIGO}</b></p>`;
    const remetente = row.email_remetente || row.template_remetente || null;
    await log.info('enviando', { id: row.id, destinatario: mascararEmail(String(row.email_destinatario)), assunto });
    try {
      if (!html) throw new Error('conteudo_final e conteudo_corpo vazios');
      await enviarViaResend(String(row.email_destinatario), assunto, html, remetente);
      await pool.query(`UPDATE email_historico_disparos SET status_id = $2, enviado_em = NOW(), ultima_tentativa = NOW(), atualizado_em = NOW(), ultimo_erro = NULL WHERE id = $1`, [row.id, idEnviado]);
      await log.info('enviado ok', { id: row.id });
    } catch (e: any) {
      const msg = String(e?.message || e);
      const tent = (row.tentativas ?? 0) + 1;
      const novoStatus = tent >= MAX_TENTATIVAS ? idFalha : idPendente;
      await log.error('falha no envio', { id: row.id, erro: msg, tentativas: tent });
      await pool.query(`UPDATE email_historico_disparos SET status_id = $2, tentativas = $3, ultimo_erro = $4, ultima_tentativa = NOW(), atualizado_em = NOW() WHERE id = $1`, [row.id, novoStatus, tent, msg]);
    }
  }
}
