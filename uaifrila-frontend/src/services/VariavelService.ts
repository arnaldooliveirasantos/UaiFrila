import { apiFetch } from '../utils/Api';
import { VARIAVEIS } from '../config/VariaveisSistema';

export interface VariavelSistema {
  id: number;
  chave: string;
  valor: string;
  valor_numerico?: number | string | null;
  descricao?: string;
  categoria?: string;
}

// Sem fallback: se a API falhar, a variável não existir ou o valor não for
// numérico, o erro sobe para a tela. Nenhum valor é inventado no frontend.
export class VariavelService {
  async listar(): Promise<VariavelSistema[]> {
    const data = await apiFetch('/api/variaveis');
    const lista = data?.variaveis ?? data?.data;
    if (!Array.isArray(lista)) throw new Error('API de variáveis não retornou uma lista');
    return lista;
  }

  async atualizar(chave: string, valor: string): Promise<any> {
    return apiFetch(`/api/variaveis/${encodeURIComponent(chave)}`, {
      method: 'PUT',
      body: JSON.stringify({ valor }),
    });
  }

  async buscarPorChave(chave: string): Promise<VariavelSistema> {
    const data = await apiFetch(`/api/variaveis/${encodeURIComponent(chave)}`);
    const variavel = data?.data;
    if (!variavel || variavel.chave !== chave) {
      throw new Error(`Variável ${chave} não encontrada na API`);
    }
    return variavel;
  }

  async buscarNumero(chave: string): Promise<number> {
    const variavel = await this.buscarPorChave(chave);
    const bruto = variavel.valor_numerico ?? variavel.valor;
    const numero = Number(bruto);
    if (bruto === null || bruto === undefined || bruto === '' || !Number.isFinite(numero)) {
      throw new Error(`Variável ${chave} não tem valor numérico válido`);
    }
    return numero;
  }

  async buscarComissaoPlataforma(): Promise<number> {
    return this.buscarNumero(VARIAVEIS.COMISSAO_PLATAFORMA_PERCENTUAL);
  }

  async buscarChatPollingMs(): Promise<number> {
    return this.buscarNumero(VARIAVEIS.CHAT_POLLING_MS);
  }
}
