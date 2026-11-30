import { apiFetch, apiGetPublic } from './api';
// SEM cache offline, SEM fallback: sem conexao ou sem dado, a API erra e a tela mostra o erro.
// Antes: em offline devolvia o ultimo mural salvo (dado velho como se fosse atual).
export class VagaService {
  static async mural(filtros: Record<string, string> = {}) {
    const q = new URLSearchParams(filtros).toString();
    const d = await apiFetch(`/api/vagas/abertas${q ? '?' + q : ''}`);
    const lista = d.data || d.vagas || d || [];
    if (!Array.isArray(lista)) throw new Error('Mural: resposta da API fora do formato esperado');
    return { lista, offline: false };
  }
  static async minhas() { const d = await apiFetch('/api/vagas/minhas'); return d.data || d.vagas || []; }
  static async publicar(body: any) { return apiFetch('/api/vagas', { method: 'POST', body: JSON.stringify(body) }); }
  static async candidatar(vagaId: number) { return apiFetch('/api/candidaturas', { method: 'POST', body: JSON.stringify({ vaga_id: vagaId }) }); }
  static async minhasCandidaturas() { const d = await apiFetch('/api/candidaturas/minhas'); return d.data || d.candidaturas || []; }
  static async cidades() { const d = await apiGetPublic('/api/cidades'); return d.data || d.cidades || []; }
  static async tiposUsuario() { const d = await apiGetPublic('/api/tipos-usuario'); return d.data || d.tipos || []; }
}
