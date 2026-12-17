import { BaseRepository } from './BaseRepository';
import { CandidaturaModel } from '../models/CandidaturaModel';
// Metodos novos: buscarComVaga, criarCandidatura, atualizarStatus, contarAtivasPorVaga.
// Antes, CandidaturaService fazia tudo isso com BaseRepository.getPool().query direto.
export class CandidaturaRepository extends BaseRepository<CandidaturaModel> {
  constructor() { super('candidaturas', CandidaturaModel); }
  async listarPorVaga(vagaId: number): Promise<CandidaturaModel[]> { const r = await this.query(`SELECT * FROM candidaturas WHERE vaga_id = $1 ORDER BY criado_em ASC`, [vagaId]); return this.mapRows(r.rows || []); }
  async listarMinhas(freelaId: number): Promise<CandidaturaModel[]> { const r = await this.query(`SELECT * FROM candidaturas WHERE freela_id = $1 OR usuario_id = $1 ORDER BY criado_em DESC`, [freelaId]); return this.mapRows(r.rows || []); }
  async buscarAtiva(vagaId: number, freelaId: number): Promise<CandidaturaModel | null> { const r = await this.query(`SELECT * FROM candidaturas WHERE vaga_id = $1 AND (freela_id = $2 OR usuario_id = $2) AND status IN ('PENDENTE','ACEITA') LIMIT 1`, [vagaId, freelaId]); return r.rows?.[0] ? this.mapRow(r.rows[0]) : null; }
  async buscarComVaga(candidaturaId: number): Promise<any | null> {
    const r = await this.query(`SELECT c.*, v.contratante_id, v.titulo, v.data_inicio, sv.chave as status_vaga_chave FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE c.id = $1`, [candidaturaId]);
    return (r.rows || [])[0] || null;
  }
  async criarCandidatura(vagaId: number, usuarioId: number): Promise<any> {
    const r = await this.query(`INSERT INTO candidaturas (vaga_id, freela_id, usuario_id, status) VALUES ($1,$2,$2,'PENDENTE') RETURNING *`, [vagaId, usuarioId]);
    return (r.rows || [])[0] || null;
  }
  async atualizarStatus(candidaturaId: number, status: string, extras: any = {}): Promise<void> {
    const sets: string[] = [`status = $2`]; const vals: any[] = [candidaturaId, status];
    let i = 3;
    if (extras.motivo_cancelamento !== undefined) { sets.push(`motivo_cancelamento = $${i++}`); vals.push(extras.motivo_cancelamento); }
    if (extras.data_cancelamento) { sets.push(`data_cancelamento = NOW()`); }
    if (extras.cancelado_por !== undefined) { sets.push(`cancelado_por = $${i++}`); vals.push(extras.cancelado_por); }
    await this.query(`UPDATE candidaturas SET ${sets.join(', ')} WHERE id = $1`, vals);
  }
  async contarAtivasPorVaga(vagaId: number, excetoId: number): Promise<{ total: number; aceitas: number }> {
    const r = await this.query(`SELECT COUNT(*) as total, COUNT(CASE WHEN status='ACEITA' THEN 1 END) as aceitas FROM candidaturas WHERE vaga_id=$1 AND status IN ('PENDENTE','ACEITA') AND id != $2`, [vagaId, excetoId]);
    const row = (r.rows || [])[0] || {};
    return { total: Number(row.total || 0), aceitas: Number(row.aceitas || 0) };
  }
  async cancelarPendentesPorUsuario(usuarioId: number): Promise<void> {
    await this.query(`UPDATE candidaturas SET status = 'CANCELADA' WHERE (freela_id = $1 OR usuario_id = $1) AND status IN ('PENDENTE','ACEITA')`, [usuarioId]);
  }
  async contarPreenchidas(vagaId: number): Promise<number> {
    const r = await this.query(`SELECT COUNT(*)::int AS n FROM candidaturas WHERE vaga_id = $1 AND status IN ('SELECIONADO','ACEITA')`, [vagaId]);
    return Number((r.rows || [])[0]?.n || 0);
  }
  async contarParaStatusVaga(vagaId: number): Promise<{ sel: number; ace: number; pend: number }> {
    const r = await this.query(`SELECT COUNT(*) FILTER (WHERE status = 'SELECIONADO')::int AS sel, COUNT(*) FILTER (WHERE status = 'ACEITA')::int AS ace, COUNT(*) FILTER (WHERE status IN ('PENDENTE','LISTA_ESPERA'))::int AS pend FROM candidaturas WHERE vaga_id = $1`, [vagaId]);
    return (r.rows || [])[0] || { sel: 0, ace: 0, pend: 0 };
  }
  async listarIdsListaEspera(vagaId: number): Promise<any[]> {
    const r = await this.query(`SELECT id FROM candidaturas WHERE vaga_id = $1 AND status = 'LISTA_ESPERA' ORDER BY COALESCE(posicao_lista_espera, 999999), criado_em ASC`, [vagaId]);
    return r.rows || [];
  }
  async atualizarPosicaoListaEspera(id: number, posicao: number): Promise<void> {
    await this.query(`UPDATE candidaturas SET posicao_lista_espera = $2 WHERE id = $1`, [id, posicao]);
  }
  async buscarPrimeiroListaEspera(vagaId: number): Promise<any | null> {
    const r = await this.query(`SELECT * FROM candidaturas WHERE vaga_id = $1 AND status = 'LISTA_ESPERA' ORDER BY COALESCE(posicao_lista_espera, 999999), criado_em ASC LIMIT 1`, [vagaId]);
    return (r.rows || [])[0] || null;
  }
  async selecionar(id: number, prazo: Date): Promise<void> {
    await this.query(`UPDATE candidaturas SET status = 'SELECIONADO', posicao_lista_espera = NULL, prazo_resposta_ate = $2 WHERE id = $1`, [id, prazo]);
  }
  async buscarComVagaQuantidade(id: number): Promise<any | null> {
    const r = await this.query(`SELECT c.*, v.contratante_id, v.titulo as vaga_titulo, v.quantidade_vagas FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id WHERE c.id = $1`, [id]);
    return (r.rows || [])[0] || null;
  }
  async contarResumoSelecao(vagaId: number): Promise<any> {
    const r = await this.query(`SELECT COUNT(*) FILTER (WHERE status = 'SELECIONADO')::int AS selecionados, COUNT(*) FILTER (WHERE status = 'ACEITA')::int AS aceitos, COUNT(*) FILTER (WHERE status = 'PENDENTE')::int AS pendentes, COUNT(*) FILTER (WHERE status = 'LISTA_ESPERA')::int AS fila FROM candidaturas WHERE vaga_id = $1`, [vagaId]);
    return (r.rows || [])[0] || { selecionados: 0, aceitos: 0, pendentes: 0, fila: 0 };
  }
  async listarMinhasEnriquecidas(freelaId: number): Promise<any[]> {
    const r = await this.query(
      `SELECT c.*, v.titulo as vaga_titulo, f.nome as vaga_funcao, v.descricao as vaga_descricao,
              v.data_inicio as vaga_data_inicio, v.data_fim as vaga_data_fim,
              v.valor_servico as vaga_valor_servico, v.valor_transporte as vaga_valor_transporte,
              v.contratante_id as vaga_contratante_id,
              sv.chave as vaga_status_chave, sv.nome_exibicao as vaga_status_nome
       FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id LEFT JOIN funcoes f ON f.id = v.funcao_id
       LEFT JOIN status_vaga sv ON sv.id = v.status_vaga_id
       WHERE c.freela_id = $1 OR c.usuario_id = $1 ORDER BY c.criado_em DESC`, [freelaId]);
    return r.rows || [];
  }
  async contarPendentesUsuario(usuarioId: number): Promise<number> {
    const r = await this.query(`SELECT COUNT(*)::int AS n FROM candidaturas WHERE (freela_id = $1 OR usuario_id = $1) AND status IN ('PENDENTE','SELECIONADO','LISTA_ESPERA')`, [usuarioId]);
    return Number((r.rows || [])[0]?.n || 0);
  }
  async existeAtiva(vagaId: number, usuarioId: number): Promise<boolean> {
    const r = await this.query(`SELECT id FROM candidaturas WHERE vaga_id = $1 AND (freela_id = $2 OR usuario_id = $2) AND status IN ('PENDENTE','SELECIONADO','LISTA_ESPERA','ACEITA')`, [vagaId, usuarioId]);
    return (r.rows || []).length > 0;
  }
  async proximaPosicaoListaEspera(vagaId: number): Promise<number> {
    const r = await this.query(`SELECT COALESCE(MAX(posicao_lista_espera), 0)::int + 1 AS prox FROM candidaturas WHERE vaga_id = $1 AND status = 'LISTA_ESPERA'`, [vagaId]);
    return Number((r.rows || [])[0]?.prox || 1);
  }
  async criarListaEspera(vagaId: number, usuarioId: number, mensagem: string | null, posicao: number): Promise<any> {
    const r = await this.query(`INSERT INTO candidaturas (vaga_id, freela_id, usuario_id, status, mensagem, posicao_lista_espera) VALUES ($1,$2,$2,'LISTA_ESPERA',$3,$4) RETURNING *`, [vagaId, usuarioId, mensagem, posicao]);
    return (r.rows || [])[0] || null;
  }
  async criarPendente(vagaId: number, usuarioId: number, mensagem: string | null): Promise<any> {
    const r = await this.query(`INSERT INTO candidaturas (vaga_id, freela_id, usuario_id, status, mensagem) VALUES ($1,$2,$2,'PENDENTE',$3) RETURNING *`, [vagaId, usuarioId, mensagem]);
    return (r.rows || [])[0] || null;
  }
  async listarPorIdsEVaga(ids: number[], vagaId: number): Promise<any[]> {
    const r = await this.query(`SELECT * FROM candidaturas WHERE id = ANY($1::int[]) AND vaga_id = $2 ORDER BY criado_em ASC`, [ids, vagaId]);
    return r.rows || [];
  }
  async listarIdsPendentesPorVaga(vagaId: number): Promise<any[]> {
    const r = await this.query(`SELECT id FROM candidaturas WHERE vaga_id = $1 AND status = 'PENDENTE' ORDER BY criado_em ASC`, [vagaId]);
    return r.rows || [];
  }
  async moverParaListaEspera(id: number, posicao: number): Promise<void> {
    await this.query(`UPDATE candidaturas SET status = 'LISTA_ESPERA', posicao_lista_espera = $2 WHERE id = $1`, [id, posicao]);
  }
  async aceitar(id: number): Promise<void> {
    await this.query(`UPDATE candidaturas SET status = 'ACEITA', posicao_lista_espera = NULL, prazo_resposta_ate = NULL WHERE id = $1`, [id]);
  }
  async recusarComMotivo(id: number, motivo: string): Promise<void> {
    await this.query(`UPDATE candidaturas SET status = 'RECUSADA', motivo_recusa = $2, posicao_lista_espera = NULL, prazo_resposta_ate = NULL WHERE id = $1`, [id, motivo]);
  }
  async listarSelecionadasExpiradas(): Promise<any[]> {
    const r = await this.query(`SELECT c.*, v.contratante_id, v.titulo as vaga_titulo FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id WHERE c.status = 'SELECIONADO' AND c.prazo_resposta_ate IS NOT NULL AND c.prazo_resposta_ate < NOW() ORDER BY c.prazo_resposta_ate ASC LIMIT 100`);
    return r.rows || [];
  }
  async marcarVisto(id: number): Promise<void> {
    await this.query(`UPDATE candidaturas SET visto_em = NOW() WHERE id = $1`, [id]);
  }
  async buscarComVagaTitulo(id: number): Promise<any | null> {
    const r = await this.query(`SELECT c.*, v.contratante_id, v.titulo FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id WHERE c.id = $1`, [id]);
    return (r.rows || [])[0] || null;
  }
  async cancelarComMotivo(id: number, motivo: string, usuarioId: number): Promise<void> {
    await this.query(`UPDATE candidaturas SET status='CANCELADA', motivo_cancelamento=$2, data_cancelamento=NOW(), cancelado_por=$3, posicao_lista_espera=NULL, prazo_resposta_ate=NULL WHERE id=$1`, [id, motivo, usuarioId]);
  }
  async buscarIdAtivaPorVagaUsuario(vagaId: number, usuarioId: number): Promise<any | null> {
    const r = await this.query(`SELECT id FROM candidaturas WHERE vaga_id=$1 AND (freela_id=$2 OR usuario_id=$2) AND status IN ('PENDENTE','SELECIONADO','LISTA_ESPERA','ACEITA') LIMIT 1`, [vagaId, usuarioId]);
    return (r.rows || [])[0] || null;
  }
  async listarMinhasAtivasMural(usuarioId: number): Promise<any[]> {
    const r = await this.query(`SELECT * FROM candidaturas WHERE (freela_id=$1 OR usuario_id=$1) AND status IN ('PENDENTE','ACEITA','EM_ANALISE')`, [usuarioId]);
    return r.rows || [];
  }
  async buscarRawPorId(id: number): Promise<any | null> {
    const r = await this.query(`SELECT * FROM candidaturas WHERE id = $1`, [id]);
    return (r.rows || [])[0] || null;
  }

}
