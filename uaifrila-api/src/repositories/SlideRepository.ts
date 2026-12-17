import { BaseRepository } from "./BaseRepository";
import { SlideModel } from "../models/SlideModel";
export class SlideRepository extends BaseRepository<SlideModel> {
  constructor() { super("landing_slides", SlideModel); }
  // Slides visiveis na landing: ativos, dentro da janela de datas, na ordem
  // de importancia (menor ordem primeiro). origem = "site" | "app".
  async listarPublicos(origem: string): Promise<SlideModel[]> {
    const o = origem === "app" ? "app" : "site";
    const r = await this.query(
      `SELECT * FROM landing_slides WHERE ativo = true
       AND (data_inicio IS NULL OR data_inicio <= CURRENT_DATE)
       AND (data_fim IS NULL OR data_fim >= CURRENT_DATE)
       AND visivel_em ILIKE $1
       ORDER BY ordem ASC, id ASC`,
      [`%${o}%`],
    );
    return this.mapRows(r.rows || []);
  }
  async listarTodosAdmin(): Promise<SlideModel[]> {
    const r = await this.query(`SELECT * FROM landing_slides ORDER BY ordem ASC, id ASC`);
    return this.mapRows(r.rows || []);
  }
}
