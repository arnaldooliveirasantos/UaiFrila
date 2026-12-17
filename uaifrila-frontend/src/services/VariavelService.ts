import { apiFetch, apiGetPublic } from '../utils/Api';
import { VARIAVEIS } from '../config/VariaveisSistema';
export interface VariavelSistema { id: number; chave: string; valor: string; valor_numerico?: number; descricao?: string; categoria?: string; }
// SEM fallback: variavel ausente ou API fora = erro explicito, nunca valor inventado.
// Quem chamava buscarNumero(chave, 15) / buscarNumero(chave, 5000) passa a tratar o erro.
export class VariavelService {
  async listar(): Promise<VariavelSistema[]> { const data = await apiFetch('/api/variaveis'); const lista = data.variaveis || data.data || data || []; if (!Array.isArray(lista)) throw new Error('Resposta invalida de /api/variaveis'); return lista; }
  static async listar(): Promise<any[]> { const inst = new VariavelService(); return await inst.listar(); }
  static listarTodos() { return this.listar(); }
  static listarAtivas() { return this.listar(); }
  listarTodos() { return this.listar(); }
  listarAtivas() { return this.listar(); }
  async atualizar(chave: string, valor: string): Promise<any> { return await apiFetch(`/api/variaveis/${chave}`, { method: 'PUT', body: JSON.stringify({ valor }) }); }
  static async atualizar(chave: string, valor: string): Promise<any> { const inst = new VariavelService(); return await inst.atualizar(chave, valor); }
  async buscarPorChave(chave: string): Promise<VariavelSistema> { const data = await apiFetch(`/api/variaveis/${chave}`); const v = data.data || data || null; if (!v) throw new Error(`Variavel ${chave} nao encontrada`); return v; }
  async buscarNumero(chave: string): Promise<number> { const v = await this.buscarPorChave(chave); const n = Number(v?.valor_numerico ?? v?.valor); if (!Number.isFinite(n)) throw new Error(`Variavel ${chave} sem valor numerico`); return n; }
  async buscarTaxaPlataforma(): Promise<number> { return this.buscarNumero(VARIAVEIS.TAXA_PLATAFORMA_PERCENTUAL); }
  async buscarChatPollingMs(): Promise<number> { return this.buscarNumero(VARIAVEIS.CHAT_POLLING_MS); }
}
