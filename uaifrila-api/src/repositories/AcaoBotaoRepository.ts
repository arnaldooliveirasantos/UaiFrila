import { BaseRepository } from "./BaseRepository";
import { AcaoBotaoModel } from "../models/AcaoBotaoModel";
export class AcaoBotaoRepository extends BaseRepository<AcaoBotaoModel> {
  constructor() { super("slide_acoes_botao", AcaoBotaoModel); }
  async listarAtivas(): Promise<AcaoBotaoModel[]> {
    const r = await this.query(`SELECT * FROM slide_acoes_botao WHERE ativo = true ORDER BY ordem ASC, id ASC`);
    return this.mapRows(r.rows || []);
  }
  async listarTodas(): Promise<AcaoBotaoModel[]> {
    const r = await this.query(`SELECT * FROM slide_acoes_botao ORDER BY ordem ASC, id ASC`);
    return this.mapRows(r.rows || []);
  }
  async buscarPorChave(chave: string): Promise<AcaoBotaoModel | null> {
    const r = await this.query(`SELECT * FROM slide_acoes_botao WHERE chave = $1 LIMIT 1`, [chave]);
    const rows = r.rows || [];
    return rows[0] ? this.mapRow(rows[0]) : null;
  }
}
