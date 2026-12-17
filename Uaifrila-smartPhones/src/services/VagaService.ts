// Vagas/candidaturas/trampos do app — mesmas APIs do frontend web.
// SEM cache offline, SEM fallback: erro da API sobe para a tela mostrar,
// e lista fora do formato { data: [...] } vira erro (listaDaApi).
import { apiFetch, apiGetPublic, apiPost, apiPut, listaDaApi } from './api';

export type TurnoVaga = {
  data: string; hora_inicio: string; hora_fim: string;
  valor_servico: number; valor_transporte: number;
};

export function dataCurta(v: any): string {
  if (!v) return '—';
  const s = String(v).slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
}
export function dataHoraCurta(v: any): string {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return dataCurta(v);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}
export function horaCurta(v: any): string { return String(v ?? '').slice(0, 5) || '—'; }
// Turnos da vaga vêm em camelCase (Model toPublic: horaInicio,
// valorServico...); turnos do trampo vêm crus em snake_case. Ler os
// dois contratos num lugar só, igual ao PainelMural web.
export const turnoHoraInicio = (t: any) => t?.horaInicio ?? t?.hora_inicio;
export const turnoHoraFim = (t: any) => t?.horaFim ?? t?.hora_fim;
export const turnoValorServico = (t: any) => Number(t?.valorServico ?? t?.valor_servico ?? 0);
export const turnoValorTransporte = (t: any) => Number(t?.valorTransporte ?? t?.valor_transporte ?? 0);
export function valorVaga(v: any): number {
  const n = Number(v?.valor_total ?? v?.valor_servico ?? v?.valor ?? 0);
  return Number.isFinite(n) ? n : 0;
}
export function cidadeVaga(v: any): string {
  return [v?.cidade_nome || v?.cidade || '', v?.cidade_estado || v?.estado_sigla || '']
    .filter(Boolean).join(' - ');
}
export function rotuloCandidatura(s: any): string {
  const x = String(s || '').toUpperCase();
  if (x === 'PENDENTE') return 'Pendente de aprovação';
  if (x === 'SELECIONADO') return 'Selecionado — confirme';
  if (x === 'LISTA_ESPERA') return 'Lista de espera';
  if (x === 'ACEITA') return 'Aprovada — aguardando início';
  if (x === 'EM_ANALISE') return 'Em análise';
  if (x === 'REJEITADA' || x === 'RECUSADA') return 'Não aprovada';
  if (x === 'CANCELADA') return 'Cancelada';
  return x || '—';
}

export class VagaService {
  // Mural: rota pública com auth opcional — com token, a API marca
  // minha_candidatura/is_minha (igual ao web, que chama sem token só
  // para visitante; aqui o usuário já está logado).
  static async mural(filtros: Record<string, string> = {}) {
    const q = new URLSearchParams(filtros).toString();
    const d = await apiFetch(`/api/vagas/abertas${q ? '?' + q : ''}`);
    return { lista: listaDaApi(d, 'Mural'), offline: false };
  }
  static async minhas() { return listaDaApi(await apiFetch('/api/vagas/minhas'), 'Minhas vagas'); }
  static async turnosDaVaga(vagaId: number) {
    return listaDaApi(await apiFetch(`/api/vagas/${vagaId}/turnos`), 'Turnos da vaga');
  }
  static async publicar(body: any) { return apiPost('/api/vagas', body); }
  static async atualizar(vagaId: number, body: any) { return apiPut(`/api/vagas/${vagaId}`, body); }
  static async cancelar(vagaId: number, motivo?: string) {
    return apiPut(`/api/vagas/${vagaId}/cancelar`, motivo ? { motivo } : {});
  }
  static async calcular(body: any) {
    const d = await apiPost('/api/vagas/calcular', body);
    if (!d?.calculo) throw new Error('Cálculo: resposta da API fora do formato esperado');
    return d.calculo;
  }
  static async candidatar(vagaId: number) { return apiPost('/api/candidaturas', { vaga_id: vagaId }); }
  static async minhasCandidaturas() {
    return listaDaApi(await apiFetch('/api/candidaturas/minhas'), 'Minhas candidaturas');
  }
  static async candidatosDaVaga(vagaId: number) {
    return listaDaApi(await apiFetch(`/api/candidaturas/vaga/${vagaId}`), 'Candidatos');
  }
  static async resumoSelecao(vagaId: number) {
    const d = await apiFetch(`/api/candidaturas/vaga/${vagaId}/selecao`);
    if (!d?.data || typeof d.data !== 'object') throw new Error('Resumo da seleção: resposta da API fora do formato esperado');
    return d.data;
  }
  static async selecionarEmLote(vagaId: number, candidaturaIds: number[]) {
    return apiPost(`/api/candidaturas/vaga/${vagaId}/selecionar`, { candidatura_ids: candidaturaIds });
  }
  static async statusCandidatura(id: number, status: 'ACEITA' | 'RECUSADA') {
    return apiPut(`/api/candidaturas/${id}/status`, { status });
  }
  static async acaoSelecao(id: number, acao: 'confirmar-selecao' | 'recusar-selecao') {
    return apiPost(`/api/candidaturas/${id}/${acao}`,
      acao === 'recusar-selecao' ? { motivo: 'Recusada pelo freela' } : {});
  }
  static async cancelarCandidatura(id: number, motivo: string) {
    return apiPost(`/api/candidaturas/${id}/cancelar`, { motivo });
  }
  static async trampoPorCandidatura(candidaturaId: number) {
    const d = await apiFetch(`/api/trampos/por-candidatura/${candidaturaId}`);
    if (!d?.data || !('trampo' in d.data) || !Array.isArray(d.data.turnos)) {
      throw new Error('Turnos do trampo: resposta da API fora do formato esperado');
    }
    return d.data as { trampo: any; turnos: any[]; valor_a_pagar: number };
  }
  static async confirmarPresenca(trampoId: number) {
    return apiPost(`/api/trampos/${trampoId}/confirmar-presenca`, {});
  }
  static async acaoTurno(turnoId: number, acao: 'checkin' | 'checkout' | 'falta') {
    return apiPut(`/api/trampo-turnos/${turnoId}/${acao}`, {});
  }
  static async avaliacoesPendentes() {
    return listaDaApi(await apiFetch('/api/avaliacoes/pendentes'), 'Avaliações pendentes');
  }
  static async avaliar(item: any, nota: number, comentario: string) {
    return apiPost('/api/avaliacoes', {
      avaliadoId: item.avaliado_id, nota, comentario, trampoId: item.trampo_id,
    });
  }
  static async abrirConversa(trampo: any) {
    const d = await apiPost('/api/conversas', {
      trampo_id: trampo.id, contratante_id: trampo.contratante_id, freela_id: trampo.freela_id,
    });
    if (!d?.data?.id) throw new Error('Conversa: resposta da API fora do formato esperado');
    return d.data;
  }
  static async categoriasComFuncoes() {
    // A API devolve linhas planas de categorias_funcao + funcoes
    // (categoria_id/categoria_nome/funcao_id/funcao_nome); aqui elas
    // viram categorias agrupadas com as funcoes dentro, que e o
    // formato que a tela de publicar usa.
    const linhas = listaDaApi(await apiFetch('/api/categorias-funcao/com-funcoes'), 'Categorias');
    const mapa = new Map<number, any>();
    for (const linha of linhas) {
      const categoriaId = Number(linha.categoria_id);
      if (!categoriaId) continue;
      if (!mapa.has(categoriaId)) {
        mapa.set(categoriaId, { id: categoriaId, nome: linha.categoria_nome, icone: linha.icone ?? null, funcoes: [] });
      }
      if (linha.funcao_id) {
        mapa.get(categoriaId).funcoes.push({ id: Number(linha.funcao_id), nome: linha.funcao_nome, categoria_id: categoriaId });
      }
    }
    return Array.from(mapa.values());
  }
  static async templates() { return listaDaApi(await apiFetch('/api/vaga-templates'), 'Templates'); }
  static async meusEnderecos() {
    return listaDaApi(await apiFetch('/api/enderecos/meus'), 'Endereços');
  }
  static async enderecoAtivo() {
    const d = await apiFetch('/api/enderecos/ativo');
    return d?.data ?? null; // null = sem endereço ativo (a tela avisa)
  }
  static async variavelNumero(chave: string): Promise<number> {
    const d = await apiFetch(`/api/variaveis/${encodeURIComponent(chave)}`);
    const variavel = d?.data;
    if (!variavel || variavel.chave !== chave) throw new Error(`Variável ${chave} não encontrada na API`);
    const bruto = variavel.valor_numerico ?? variavel.valor;
    const numero = Number(bruto);
    if (bruto === null || bruto === undefined || bruto === '' || !Number.isFinite(numero)) {
      throw new Error(`Variável ${chave} não tem valor numérico válido`);
    }
    return numero;
  }
  static async cidades() { return listaDaApi(await apiGetPublic('/api/cidades'), 'Cidades'); }
  static async tiposUsuario() { return listaDaApi(await apiGetPublic('/api/tipos-usuario'), 'Tipos de usuário'); }
}
