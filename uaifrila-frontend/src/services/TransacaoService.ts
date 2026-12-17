
import { apiFetch } from '../utils/Api';

export class TransacaoService {
  // Sem fallback de rota: listar() é /api/transacoes e minhas() é
  // /api/transacoes/minhas. Erro de uma não vira chamada silenciosa à outra.
  static async listar(): Promise<any[]> {
    const data = await apiFetch('/api/transacoes');
    const lista = data?.transacoes ?? data?.data;
    if (!Array.isArray(lista)) throw new Error('API de transações não retornou uma lista');
    return lista;
  }
  static async minhas(): Promise<any[]> {
    const data = await apiFetch('/api/transacoes/minhas');
    const lista = data?.transacoes ?? data?.data;
    if (!Array.isArray(lista)) throw new Error('API de transações não retornou uma lista');
    return lista;
  }
}
