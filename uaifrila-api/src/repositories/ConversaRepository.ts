import { BaseRepository } from "./BaseRepository";
import { ConversaModel } from "../models/ConversaModel";
export class ConversaRepository extends BaseRepository<ConversaModel> {
  constructor() {
    super("conversas", ConversaModel);
  }
  async listarPorUsuario(usuarioId: number): Promise<ConversaModel[]> {
    // Lista do chat (site e app): outra pessoa, titulo da vaga, ultima
    // mensagem e nao lidas, ordenada pela conversa mais recente.
    const r = await this.query(
      `SELECT c.*,
              outro.id AS outro_id,
              outro.nome_completo AS outro_nome,
              outro.foto AS outro_foto,
              v.titulo AS trampo_titulo,
              ultima.texto AS ultima_mensagem_texto,
              COALESCE(nao_lidas.total, 0) AS nao_lidas
         FROM conversas c
         JOIN usuarios outro
           ON outro.id = CASE WHEN c.freela_id = $1 THEN c.contratante_id ELSE c.freela_id END
         LEFT JOIN trampos t ON t.id = c.trampo_id
         LEFT JOIN vagas v ON v.id = t.vaga_id
         LEFT JOIN LATERAL (
           SELECT m.texto FROM mensagens m
            WHERE m.conversa_id = c.id
            ORDER BY m.criado_em DESC, m.id DESC
            LIMIT 1
         ) ultima ON TRUE
         LEFT JOIN LATERAL (
           SELECT COUNT(*)::int AS total FROM mensagens m
            WHERE m.conversa_id = c.id AND m.remetente_id != $1 AND m.lida_em IS NULL
         ) nao_lidas ON TRUE
        WHERE c.freela_id = $1 OR c.contratante_id = $1
        ORDER BY COALESCE(c.ultima_mensagem_at, c.criado_em) DESC`,
      [usuarioId],
    );
    return this.mapRows(r.rows || []);
  }
  async buscarPorTrampo(trampoId: number): Promise<ConversaModel | null> {
    const r = await this.query(
      `SELECT * FROM conversas WHERE trampo_id = $1 LIMIT 1`,
      [trampoId],
    );
    const rows = r.rows || [];
    return rows[0] ? this.mapRow(rows[0]) : null;
  }
  async tocarUltimaMensagem(conversaId: number): Promise<void> {
    await this.query(
      `UPDATE conversas SET ultima_mensagem_at = NOW() WHERE id = $1`,
      [conversaId],
    );
  }
}
