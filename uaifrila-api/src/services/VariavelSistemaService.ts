import { BaseService } from './BaseService';
import { VariavelSistemaRepository } from '../repositories/VariavelSistemaRepository';
import { VariavelSistemaModel } from '../models/VariavelSistemaModel';
import { VARIAVEIS } from '../config/VariaveisSistema';
import { ProvedorPagamentoRepository } from '../repositories/ProvedorPagamentoRepository';
// SEM fallback: variavel ausente = erro explicito. Rode o seed 00-CRIACAO-BANCO-NOVO-COMPLETO.sql
// que ja deve conter PRAZO_CANCELAMENTO_*_MINUTOS. A chave legada *_HORAS NAO e mais lida.
export class VariavelSistemaService extends BaseService<VariavelSistemaModel> {
  constructor() { super(new VariavelSistemaRepository()); }
  private get repoVar(): VariavelSistemaRepository { return this.getRepo() as VariavelSistemaRepository; }
  async buscarPorChave(chave: string): Promise<VariavelSistemaModel | null> { return await this.repoVar.buscarPorChave(chave); }
  async buscarValorObrigatorio(chave: string): Promise<string> { return await this.repoVar.buscarValorObrigatorio(chave); }
  async buscarNumeroObrigatorio(chave: string): Promise<number> { return await this.repoVar.buscarNumeroObrigatorio(chave); }
  async buscarBooleanObrigatorio(chave: string): Promise<boolean> { const v = await this.buscarValorObrigatorio(chave); return v === 'true' || v === '1'; }
  async getConfigCancelamento() {
    const prazoMin = await this.buscarNumeroObrigatorio(VARIAVEIS.PRAZO_CANCELAMENTO_CANDIDATURA_MINUTOS);
    const prazoVagaMin = await this.buscarNumeroObrigatorio(VARIAVEIS.PRAZO_CANCELAMENTO_VAGA_MINUTOS);
    const motivoMin = await this.buscarNumeroObrigatorio(VARIAVEIS.MOTIVO_CANCELAMENTO_MIN_CARACTERES);
    const notificar = await this.buscarBooleanObrigatorio(VARIAVEIS.NOTIFICAR_CANCELAMENTO);
    return { prazoHoras: prazoMin / 60, prazoVagaHoras: prazoVagaMin / 60, prazoMin, prazoVagaMin, motivoMin, notificar };
  }
  async getConfigPagamento() {
    const taxaPlataforma = await this.buscarNumeroObrigatorio(VARIAVEIS.COMISSAO_PLATAFORMA_PERCENTUAL);
    const provedorRepo = new ProvedorPagamentoRepository();
    const provedor: any = await provedorRepo.buscarAtivo();
    if (!provedor) throw new Error('Nenhum provedor de pagamento ativo - configure em Provedores de Pagamento (admin)');
    const taxaPix = Number(provedor.taxaPixPercentual ?? provedor.taxa_pix_percentual);
    const taxaCartao = Number(provedor.taxaCartaoPercentual ?? provedor.taxa_cartao_percentual);
    if (!Number.isFinite(taxaPix) || !Number.isFinite(taxaCartao)) throw new Error('Provedor ativo sem taxa_pix_percentual / taxa_cartao_percentual');
    const pixChave = provedor.pixChaveRecebimento ?? provedor.pix_chave_recebimento ?? '';
    const multa = await this.buscarNumeroObrigatorio(VARIAVEIS.TAXA_CANCELAMENTO_VALOR);
    const escrowHoras = await this.buscarNumeroObrigatorio(VARIAVEIS.ESCROW_LIBERACAO_AUTOMATICA_HORAS);
    return { taxaPlataforma, taxaPix, taxaCartao, multa, escrowHoras, pixChave };
  }
  async listarPorCategoria(categoria: string): Promise<VariavelSistemaModel[]> { return await this.repoVar.listarPorCategoria(categoria); }
  async listarPorGrupo(grupo: string): Promise<VariavelSistemaModel[]> { return this.listarPorCategoria(grupo); }
  async atualizarPorChave(chave: string, valor: string): Promise<VariavelSistemaModel | null> {
    const existente: any = await this.repoVar.buscarPorChave(chave);
    if (!existente) throw new Error(`Variavel ${chave} nao encontrada`);
    const num = parseFloat(valor);
    const payload: any = { valor, valor_numerico: isNaN(num) ? null : num, atualizado_em: new Date() };
    return await this.getRepo().atualizarGenerico(existente.id, payload);
  }
}
