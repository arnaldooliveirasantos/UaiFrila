import { apiFetch, apiGetPublic } from '../utils/Api';

export interface Cidade {
  id: number;
  nome: string;
  estado: string;
  estado_sigla: string;
  sigla?: string;
  ativa: boolean;
  ativo?: boolean;
  lat?: number;
  lng?: number;
}

function extrairCidades(data: any, rota: string): Cidade[] {
  const lista = data?.data ?? data?.cidades;
  if (!Array.isArray(lista)) throw new Error(`API de cidades não retornou uma lista em ${rota}`);
  return lista;
}

// Sem fallback: cada método chama uma única rota e propaga o erro.
// Antes, listarAtivas/listarTodas/listarPorEstado caíam para listar() em
// qualquer falha (inclusive lista vazia), escondendo o erro e devolvendo
// cidades erradas para a tela.
export class CidadeService {
  static async listar(): Promise<Cidade[]> {
    return extrairCidades(await apiGetPublic('/api/cidades'), '/api/cidades');
  }

  static async listarAtivas(): Promise<Cidade[]> {
    return extrairCidades(await apiGetPublic('/api/cidades/ativas'), '/api/cidades/ativas');
  }

  static async listarTodas(): Promise<Cidade[]> {
    return extrairCidades(await apiGetPublic('/api/cidades/todas'), '/api/cidades/todas');
  }

  static async listarPorEstado(estadoId: number): Promise<Cidade[]> {
    if (!estadoId) throw new Error('estadoId obrigatório para listar cidades por estado');
    const rota = `/api/cidades/estado/${estadoId}`;
    return extrairCidades(await apiGetPublic(rota), rota);
  }

  static async listarPorEstadoSigla(sigla: string): Promise<Cidade[]> {
    if (!sigla) throw new Error('sigla obrigatória para listar cidades por estado');
    const rota = `/api/cidades/por-estado/${encodeURIComponent(sigla)}`;
    return extrairCidades(await apiGetPublic(rota), rota);
  }

  static async atualizarStatus(id: number, ativa: boolean): Promise<any> {
    return apiFetch(`/api/cidades/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ativa, ativo: ativa }),
    });
  }

  static async atualizar(id: number, dados: any): Promise<any> {
    return apiFetch(`/api/cidades/${id}`, {
      method: 'PUT',
      body: JSON.stringify(dados),
    });
  }
}

export default CidadeService;
