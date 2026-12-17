import { BaseRepository } from './BaseRepository';
import { CategoriaFuncaoModel } from '../models/CategoriaFuncaoModel';
export class CategoriaFuncaoRepository extends BaseRepository<CategoriaFuncaoModel> {
  constructor() { super('categorias_funcao', CategoriaFuncaoModel); }
  async listarAtivas(): Promise<CategoriaFuncaoModel[]> {
    const r = await this.query(`SELECT * FROM categorias_funcao WHERE ativa = true ORDER BY nome`);
    return this.mapRows(r.rows || []);
  }
  async listarComFuncoes(): Promise<any[]> {
    const r = await this.query(`SELECT cf.id AS categoria_id, cf.nome AS categoria_nome, cf.icone,
      f.id AS funcao_id, f.nome AS funcao_nome FROM categorias_funcao cf LEFT JOIN funcoes f ON f.categoria_id = cf.id AND f.ativa = true WHERE cf.ativa = true ORDER BY cf.nome, f.nome`);
    return r.rows || [];
  }

}
