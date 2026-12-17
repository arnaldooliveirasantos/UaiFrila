import { BaseService } from './BaseService';
import { CategoriaFuncaoRepository } from '../repositories/CategoriaFuncaoRepository';
import { CategoriaFuncaoModel } from '../models/CategoriaFuncaoModel';
export class CategoriaFuncaoService extends BaseService<CategoriaFuncaoModel> {
  constructor() { super(new CategoriaFuncaoRepository()); }
  async listarAtivas(): Promise<CategoriaFuncaoModel[]> { return await (this.getRepo() as CategoriaFuncaoRepository).listarAtivas(); }
  async listarComFuncoes(): Promise<any[]> {
    return await (this.getRepo() as CategoriaFuncaoRepository).listarComFuncoes();
  }
}
