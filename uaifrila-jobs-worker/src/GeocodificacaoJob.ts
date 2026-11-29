// GeocodificacaoJob.ts - CORRIGIDO com base no Index.ts antigo do geocodificacao-worker
// Regras copiadas do Index antigo, sem inventar:
// - Busca em lote com FOR UPDATE SKIP LOCKED: 2 instancias nao pegam o mesmo endereco
// - latitude/longitude NULL OU = 0 = sem coordenada
// - Backoff: so tenta de novo apos GEOCODIFICACAO_RETRY_MINUTOS desde a ultima tentativa
// - Desiste apos GEOCODIFICACAO_MAX_TENTATIVAS: fica com geocodificacao_erro e sai da fila
// - Cidade/estado via JOIN cidades + estados (cidade_id -> cidades.nome, estado_id -> estados.sigla)
// - Sucesso: grava lat/lng + limpa erro. Falha: incrementa tentativas + grava motivo + hora
// - Nunca apaga coordenada existente, nunca toca em endereco que ja tem lat/lng validos
// - Sleep 1100ms entre enderecos (Nominatim: 1 req/segundo)
// - Todo erro gera log. Sem fallback, sem inventar coordenada.
// Diferenca para o Index antigo: ele era um worker sozinho com seu proprio setInterval.
// Aqui ele e uma funcao chamada pelo tick do jobs-worker (que ja tem o proprio intervalo).
import { Pool } from 'pg';
import { WorkerLogger } from './Logger';
import { geocodificar } from './Geocodificacao';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function processarGeocodificacao(pool: Pool, log: WorkerLogger) {
  const BATCH = Number(process.env.GEOCODIFICACAO_BATCH_SIZE) || 10;
  const MAX_TENTATIVAS = Number(process.env.GEOCODIFICACAO_MAX_TENTATIVAS) || 10;
  const RETRY_MINUTOS = Number(process.env.GEOCODIFICACAO_RETRY_MINUTOS) || 60;

  const client = await pool.connect();
  try {
    const pendentes = await client.query(
      `WITH locked AS (
         SELECT id FROM enderecos
         WHERE (latitude IS NULL OR longitude IS NULL OR latitude = 0 OR longitude = 0)
           AND COALESCE(geocodificacao_tentativas, 0) < $1::int
           AND (geocodificacao_ultima_tentativa IS NULL OR geocodificacao_ultima_tentativa < NOW() - ($2::int || ' minutes')::interval)
         ORDER BY COALESCE(geocodificacao_ultima_tentativa, criado_em) ASC
         LIMIT $3::int FOR UPDATE SKIP LOCKED
       )
       SELECT e.id, e.logradouro, e.numero, e.bairro, e.cep, c.nome AS cidade_nome, es.sigla AS estado_sigla,
              COALESCE(e.geocodificacao_tentativas, 0) AS tentativas
       FROM enderecos e JOIN locked ON locked.id = e.id
       LEFT JOIN cidades c ON c.id = e.cidade_id
       LEFT JOIN estados es ON es.id = c.estado_id`,
      [MAX_TENTATIVAS, RETRY_MINUTOS, BATCH]);
    await log.info('geocodificacao tick inicio', { pendentes: pendentes.rows.length, batch: BATCH });
    let ok = 0, falhou = 0, desistiu = 0;
    for (const end of pendentes.rows) {
      try {
        const r = await geocodificar({ logradouro: end.logradouro, numero: end.numero, bairro: end.bairro, cidade: end.cidade_nome, estado: end.estado_sigla, cep: end.cep });
        if (r.coords) {
          await client.query(`UPDATE enderecos SET latitude=$2, longitude=$3, geocodificacao_tentativas=COALESCE(geocodificacao_tentativas,0)+1, geocodificacao_ultima_tentativa=NOW(), geocodificacao_erro=NULL, atualizado_em=NOW() WHERE id=$1`, [end.id, r.coords.latitude, r.coords.longitude]);
          ok++; await log.info('geocodificado', { endereco_id: end.id, cidade: end.cidade_nome, cep: end.cep });
        } else {
          const novaTentativa = Number(end.tentativas) + 1;
          await client.query(`UPDATE enderecos SET geocodificacao_tentativas=$2, geocodificacao_ultima_tentativa=NOW(), geocodificacao_erro=$3, atualizado_em=NOW() WHERE id=$1`, [end.id, novaTentativa, r.motivo]);
          falhou++;
          if (novaTentativa >= MAX_TENTATIVAS) { desistiu++; await log.warn('desistiu apos max tentativas', { endereco_id: end.id, cidade: end.cidade_nome, cep: end.cep, motivo: r.motivo, tentativas: novaTentativa }); }
          else await log.warn('falha, tenta de novo depois', { endereco_id: end.id, cidade: end.cidade_nome, cep: end.cep, motivo: r.motivo, tentativas: novaTentativa });
        }
      } catch (e: any) {
        falhou++; await log.error('erro ao processar endereco', { endereco_id: end.id, erro: String(e?.message || e).slice(0, 500) });
        try { await client.query(`UPDATE enderecos SET geocodificacao_tentativas=COALESCE(geocodificacao_tentativas,0)+1, geocodificacao_ultima_tentativa=NOW(), geocodificacao_erro='ERRO_WORKER', atualizado_em=NOW() WHERE id=$1`, [end.id]); } catch (e2: any) { await log.error('erro ao gravar falha', { endereco_id: end.id, erro: String(e2?.message || e2).slice(0, 500) }); }
      }
      await sleep(1100); // Nominatim: max ~1 req/segundo
    }
    await log.info('geocodificacao tick fim ok', { ok, falhou, desistiu });
  } catch (e: any) { await log.error('geocodificacao tick falhou', { erro: String(e?.message || e).slice(0, 500) }); }
  finally { client.release(); }
}
