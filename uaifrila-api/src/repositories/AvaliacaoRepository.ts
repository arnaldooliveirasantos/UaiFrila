import { BaseRepository } from './BaseRepository';
import { AvaliacaoModel } from '../models/AvaliacaoModel';
export class AvaliacaoRepository extends BaseRepository<AvaliacaoModel> {
  constructor() { super('avaliacoes', AvaliacaoModel); }
  async listarPorAvaliado(avaliadoId: number): Promise<AvaliacaoModel[]> {
    const result = await this.query(`SELECT * FROM avaliacoes WHERE avaliado_id = $1 ORDER BY criado_em DESC`, [avaliadoId]);
    return this.mapRows(result.rows || result);
  }
  async listarPorAvaliador(avaliadorId: number): Promise<AvaliacaoModel[]> {
    const result = await this.query(`SELECT * FROM avaliacoes WHERE avaliador_id = $1 ORDER BY criado_em DESC`, [avaliadorId]);
    return this.mapRows(result.rows || result);
  }
  async mediaPorAvaliado(avaliadoId: number): Promise<number> {
    const result = await this.query(`SELECT AVG(nota) as media FROM avaliacoes WHERE avaliado_id = $1`, [avaliadoId]);
    return Number((result.rows||result)[0]?.media || 5);
  }
  async verificarJaAvaliou(trampoId: number, avaliadorId: number): Promise<boolean> {
    const result = await this.query(`SELECT id FROM avaliacoes WHERE trampo_id = $1 AND avaliador_id = $2 LIMIT 1`, [trampoId, avaliadorId]);
    const rows = result.rows || result;
    return rows.length > 0;
  }
  async listarPendentes(usuarioId: number): Promise<any[]> {
    const r = await this.query(
      `SELECT t.id as trampo_id, t.vaga_id, v.titulo as vaga_titulo,
              CASE WHEN t.freela_id = $1 THEN t.contratante_id ELSE t.freela_id END as avaliado_id,
              CASE WHEN t.freela_id = $1 THEN u2.nome_completo ELSE u1.nome_completo END as avaliado_nome,
              t.data_fim
       FROM trampos t JOIN vagas v ON v.id = t.vaga_id
       LEFT JOIN usuarios u1 ON u1.id = t.contratante_id
       LEFT JOIN usuarios u2 ON u2.id = t.freela_id
       WHERE (t.freela_id = $1 OR t.contratante_id = $1) AND t.status = 'FINALIZADO'
         AND NOT EXISTS (SELECT 1 FROM avaliacoes a WHERE a.trampo_id = t.id AND a.avaliador_id = $1)
       ORDER BY t.data_fim DESC NULLS LAST`, [usuarioId]);
    return r.rows || [];
  }

}
