import { BaseService } from './BaseService';
import { StatusVagaRepository } from '../repositories/StatusVagaRepository';
import { StatusVagaModel } from '../models/StatusVagaModel';
import { registrarErro } from '../utils/registrarErro';
// SEM fallback: erro no banco NAO vira lista vazia (que escondia o problema e quebrava podeEditar/podeCancelar).
export class StatusVagaService extends BaseService<StatusVagaModel> {
  constructor() { super(new StatusVagaRepository()); }
  async listar(): Promise<StatusVagaModel[]> { try { return await (this.repo as StatusVagaRepository).listarOrdenado(); } catch (e: any) { await registrarErro('StatusVagaService.listar', e); throw e; } }
  async listarAtivos(): Promise<StatusVagaModel[]> { try { return await (this.repo as StatusVagaRepository).listarAtivos(); } catch (e: any) { await registrarErro('StatusVagaService.listarAtivos', e); throw e; } }
  async buscarPorChave(chave: string): Promise<StatusVagaModel> { const s = await (this.repo as StatusVagaRepository).buscarPorChave(chave.toUpperCase()); if (!s) throw new Error(`Status ${chave} nao encontrado`); return s; }
  async podeEditar(chave: string): Promise<boolean> { const s = await this.buscarPorChave(chave); return (s as any).permiteEditar ?? (s as any).permite_editar ?? true; }
  async podeCancelar(chave: string): Promise<boolean> { const s = await this.buscarPorChave(chave); return (s as any).permiteCancelar ?? (s as any).permite_cancelar ?? true; }
  async podeCandidatar(chave: string): Promise<boolean> { const s = await this.buscarPorChave(chave); return (s as any).permiteCandidatar ?? (s as any).permite_candidatar ?? true; }
}
