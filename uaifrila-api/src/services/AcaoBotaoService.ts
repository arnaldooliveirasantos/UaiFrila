import { BaseService } from './BaseService';
import { AcaoBotaoRepository } from '../repositories/AcaoBotaoRepository';
import { AcaoBotaoModel } from '../models/AcaoBotaoModel';
import { registrarErro } from '../utils/registrarErro';

// Acoes do botao do slide, vindas da tabela slide_acoes_botao.
// PUBLICO: a landing (site e app) le o destino certo para a origem dela.
// ADMIN: o painel edita rotulo e destinos sem mexer em codigo.
export class AcaoBotaoService extends BaseService<AcaoBotaoModel> {
  constructor() { super(new AcaoBotaoRepository()); }
  private getAcaoRepo(): AcaoBotaoRepository { return this.getRepo() as AcaoBotaoRepository; }

  // PUBLICO — destino ja resolvido para a origem pedida.
  async listarPublicas(origem: string): Promise<any[]> {
    try {
      const lista = await this.getAcaoRepo().listarAtivas();
      const o = origem === 'app' ? 'app' : 'site';
      return lista.map((a: any) => ({
        id: a.id, chave: a.chave, rotulo: a.rotulo, descricao: a.descricao,
        icone: a.icone, destino: o === 'app' ? a.destinoApp : a.destinoSite,
        destino_site: a.destinoSite, destino_app: a.destinoApp,
        ativo: a.ativo, ordem: a.ordem,
      }));
    } catch (e: any) { this.handleError(e, 'AcaoBotaoService.listarPublicas'); }
  }
  async listarAdmin(): Promise<AcaoBotaoModel[]> {
    try { return await this.getAcaoRepo().listarTodas(); }
    catch (e: any) { this.handleError(e, 'AcaoBotaoService.listarAdmin'); }
  }
  // Usado pelo SlideService: acao tem que existir e estar ativa.
  async validarChave(chave: string): Promise<void> {
    const acao = await this.getAcaoRepo().buscarPorChave(String(chave || ''));
    if (!acao) throw new Error('Ação do botão inválida: ' + chave);
    if (!acao.ativo) throw new Error('Ação do botão inativa: ' + chave);
  }
  async atualizar(id: number, dados: any): Promise<AcaoBotaoModel | null> {
    try {
      const existe = await this.getAcaoRepo().buscarPorId(id);
      if (!existe) throw new Error('Ação do botão não encontrada');
      const limpo: any = {};
      if (dados.rotulo !== undefined) {
        if (!String(dados.rotulo || '').trim()) throw new Error('Rótulo da ação é obrigatório');
        limpo.rotulo = String(dados.rotulo).trim();
      }
      if (dados.descricao !== undefined) limpo.descricao = String(dados.descricao || '');
      if (dados.icone !== undefined) limpo.icone = String(dados.icone || '');
      if (dados.destino_site !== undefined) {
        if (!String(dados.destino_site || '').trim()) throw new Error('Destino no site é obrigatório');
        limpo.destino_site = String(dados.destino_site).trim();
      }
      if (dados.destino_app !== undefined) {
        if (!String(dados.destino_app || '').trim()) throw new Error('Destino no app é obrigatório');
        limpo.destino_app = String(dados.destino_app).trim();
      }
      if (dados.ativo !== undefined) limpo.ativo = dados.ativo === true || dados.ativo === 1 || dados.ativo === 'true' || dados.ativo === '1';
      if (dados.ordem !== undefined) {
        const n = Number(dados.ordem);
        if (!Number.isInteger(n) || n < 1) throw new Error('Ordem deve ser número inteiro maior que 0');
        limpo.ordem = n;
      }
      return await this.getAcaoRepo().atualizarGenerico(id, limpo);
    } catch (e: any) { registrarErro('AcaoBotaoService.atualizar', e, { id }); this.handleError(e, 'AcaoBotaoService.atualizar'); }
  }
}
