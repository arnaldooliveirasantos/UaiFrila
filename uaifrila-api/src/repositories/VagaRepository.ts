import { BaseRepository } from "./BaseRepository";
import { VagaModel } from "../models/VagaModel";
// Metodos novos: listarMural, atualizarStatusVaga. Antes, VagaService fazia isso
// com BaseRepository.getPool().query direto.
export class VagaRepository extends BaseRepository<VagaModel> {
  constructor() { super("vagas", VagaModel); }
  async listarAbertas(): Promise<VagaModel[]> {
    const r = await this.query(`SELECT v.*, sv.chave as status_chave, sv.nome_exibicao as status_nome FROM vagas v JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE sv.chave IN ('AGUARDANDO_CANDIDATURA','AGUARDANDO_ACEITE') ORDER BY v.criado_em DESC`);
    return this.mapRows(r.rows || r);
  }
  async listarPorContratante(contratanteId: number): Promise<VagaModel[]> {
    const r = await this.query(`SELECT v.*, sv.chave as status_chave FROM vagas v JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE v.contratante_id = $1 ORDER BY v.criado_em DESC`, [contratanteId]);
    return this.mapRows(r.rows || r);
  }
  async buscarCompletaPorId(id: number): Promise<any> {
    const r = await this.query(`SELECT v.*, sv.chave as status_chave, sv.nome_exibicao as status_nome FROM vagas v JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE v.id = $1`, [id]);
    const rows = r.rows || r;
    return rows[0] || null;
  }
  // Mural: vagas com inicio anterior a hoje NAO aparecem.
  // REGRA DO DONO (mesma do VagaService.listarMuralParaUsuario): a vaga do
  // criador nunca some — fura o filtro de status e o de data, menos CANCELADA.
  async listarMural(contratanteId?: number | null): Promise<any[]> {
    const r = await this.query(`SELECT v.*, f.nome as funcao, sv.chave as status_chave, sv.nome_exibicao as status_nome, sv.cor_hex as status_cor, sv.permite_editar, sv.permite_cancelar, sv.permite_candidatar FROM vagas v LEFT JOIN funcoes f ON f.id = v.funcao_id JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE ((sv.chave IN ('AGUARDANDO_CANDIDATURA','AGUARDANDO_ACEITE') AND (v.data_inicio IS NULL OR DATE(v.data_inicio) >= CURRENT_DATE)) OR (v.contratante_id = $1 AND sv.chave <> 'CANCELADA')) ORDER BY v.criado_em DESC`, [contratanteId || null]);
    return r.rows || [];
  }
  async buscarVagaComStatus(vagaId: number): Promise<any | null> {
    const r = await this.query(`SELECT v.*, sv.chave as status_chave, sv.permite_candidatar FROM vagas v JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE v.id = $1`, [vagaId]);
    return (r.rows || [])[0] || null;
  }
  // Troca o status_vaga_id da vaga pela chave (ex.: 'AGUARDANDO_ACEITE', 'CANCELADA').
  async atualizarStatusVaga(vagaId: number, chaveStatus: string): Promise<boolean> {
    const r = await this.query(`UPDATE vagas SET status_vaga_id = (SELECT id FROM status_vaga WHERE chave = $2) WHERE id = $1`, [vagaId, chaveStatus]);
    return (r.rowCount || 0) > 0;
  }
  async buscarComStatusChave(vagaId: number): Promise<any | null> {
    const r = await this.query(`SELECT v.*, sv.chave as status_chave FROM vagas v LEFT JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE v.id = $1`, [vagaId]);
    return (r.rows || [])[0] || null;
  }
  async buscarParaCandidatura(vagaId: number): Promise<any | null> {
    const r = await this.query(`SELECT v.*, sv.chave as status_chave, sv.permite_candidatar FROM vagas v JOIN status_vaga sv ON sv.id = v.status_vaga_id WHERE v.id = $1`, [vagaId]);
    return (r.rows || [])[0] || null;
  }
  async atualizarStatusPorChaveSeExistir(vagaId: number, chave: string): Promise<boolean> {
    const rs = await this.query(`SELECT id FROM status_vaga WHERE chave = $1`, [chave]);
    const status = (rs.rows || [])[0];
    if (!status) return false;
    await this.query(`UPDATE vagas SET status_vaga_id = $1 WHERE id = $2`, [status.id, vagaId]);
    return true;
  }
  async buscarDatasPorId(vagaId: number): Promise<any | null> {
    const r = await this.query(`SELECT data_inicio, data_fim FROM vagas WHERE id = $1`, [vagaId]);
    return (r.rows || [])[0] || null;
  }
  async buscarContratanteIdPorId(vagaId: number): Promise<number | null> {
    const r = await this.query(`SELECT contratante_id FROM vagas WHERE id = $1`, [vagaId]);
    const row = (r.rows || [])[0];
    return row ? Number(row.contratante_id) : null;
  }
  async buscarIdEContratante(vagaId: number): Promise<any | null> {
    const r = await this.query(`SELECT id, contratante_id FROM vagas WHERE id = $1`, [vagaId]);
    return (r.rows || [])[0] || null;
  }

}
