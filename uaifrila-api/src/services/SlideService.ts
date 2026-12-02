import { BaseService } from './BaseService';
import { SlideRepository } from '../repositories/SlideRepository';
import { SlideModel } from '../models/SlideModel';
import { registrarErro } from '../utils/registrarErro';
import { AcaoBotaoRepository } from '../repositories/AcaoBotaoRepository';

// ACOES: nao ha mais lista fixa aqui. As acoes validas estao na tabela
// slide_acoes_botao e sao validadas por AcaoBotaoRepository abaixo.

export class SlideService extends BaseService<SlideModel> {
  constructor() { super(new SlideRepository()); }
  // NUNCA chame um helper de `repo()`: BaseService ja tem a propriedade
  // `this.repo` (o repositorio). Um metodo com o mesmo nome e sobrescrito
  // pela atribuicao do construtor e `this.getSlideRepo()` vira "not a function".
  // Padrao do projeto: getVagaRepo() no VagaService, getSlideRepo() aqui.
  private getSlideRepo(): SlideRepository { return this.getRepo() as SlideRepository; }

  // PUBLICO — usado pela landing (site e app). Sem token.
  async listarPublicos(origem: string): Promise<SlideModel[]> {
    try { return await this.getSlideRepo().listarPublicos(origem); }
    catch (e: any) { this.handleError(e, 'SlideService.listarPublicos'); }
  }
  async listarAdmin(): Promise<SlideModel[]> {
    try { return await this.getSlideRepo().listarTodosAdmin(); }
    catch (e: any) { this.handleError(e, 'SlideService.listarAdmin'); }
  }

  // Valida e normaliza. Sem fallback: dado invalido = erro explicito.
  // A acao do botao e validada CONTRA A TABELA slide_acoes_botao
  // (tem que existir e estar ativa) — por isso validar() e async.
  private async validar(dados: any, parcial = false): Promise<any> {
    const out: any = {};
    const pegar = (snake: string, camel: string) => dados[snake] !== undefined ? dados[snake] : dados[camel];
    const titulo = pegar('titulo', 'titulo');
    if (!parcial || titulo !== undefined) {
      if (!String(titulo || '').trim()) throw new Error('Título do slide é obrigatório');
      out.titulo = String(titulo).trim();
    }
    const subtitulo = pegar('subtitulo', 'subtitulo');
    if (subtitulo !== undefined) out.subtitulo = String(subtitulo || '');
    const descricao = pegar('descricao', 'descricao');
    if (descricao !== undefined) {
      if (String(descricao || '').length > 300) throw new Error('Descrição do slide: máximo 300 caracteres');
      out.descricao = String(descricao || '');
    }
    const imagem = pegar('imagem_url', 'imagemUrl');
    if (imagem !== undefined) out.imagem_url = String(imagem || '');
    const textoBotao = pegar('texto_botao', 'textoBotao');
    if (textoBotao !== undefined) out.texto_botao = String(textoBotao || 'Começar');
    const acao = pegar('acao_botao', 'acaoBotao');
    if (acao !== undefined) {
      const acaoRow = await new AcaoBotaoRepository().buscarPorChave(String(acao));
      if (!acaoRow) throw new Error('Ação do botão inválida: ' + acao);
      if (!acaoRow.ativo) throw new Error('Ação do botão inativa: ' + acao);
      out.acao_botao = String(acao);
    }
    const ordem = pegar('ordem', 'ordem');
    if (ordem !== undefined) {
      const n = Number(ordem);
      if (!Number.isInteger(n) || n < 1) throw new Error('Ordem deve ser número inteiro maior que 0');
      out.ordem = n;
    }
    const duracao = pegar('duracao_segundos', 'duracaoSegundos');
    if (duracao !== undefined) {
      const n = Number(duracao);
      if (!Number.isInteger(n) || n < 3 || n > 15) throw new Error('Duração deve ser de 3 a 15 segundos');
      out.duracao_segundos = n;
    }
    const ativo = pegar('ativo', 'ativo');
    if (ativo !== undefined) out.ativo = ativo === true || ativo === 1 || ativo === 'true' || ativo === '1';
    const visivel = pegar('visivel_em', 'visivelEm');
    if (visivel !== undefined) {
      const v = Array.isArray(visivel) ? visivel.join(',') : String(visivel);
      if (!/(site|app)/.test(v)) throw new Error('Visível em: escolha Site e/ou Smartphone');
      out.visivel_em = v;
    }
    const di = pegar('data_inicio', 'dataInicio');
    if (di !== undefined) out.data_inicio = di || null;
    const df = pegar('data_fim', 'dataFim');
    if (df !== undefined) out.data_fim = df || null;
    if (out.data_inicio && out.data_fim && out.data_fim < out.data_inicio) throw new Error('Data fim deve ser maior que data início');
    return out;
  }

  async criar(dados: any): Promise<SlideModel> {
    try {
      const limpo = await this.validar(dados);
      if (limpo.ordem === undefined) limpo.ordem = 1;
      if (limpo.duracao_segundos === undefined) limpo.duracao_segundos = 5;
      if (limpo.ativo === undefined) limpo.ativo = true;
      if (!limpo.visivel_em) limpo.visivel_em = 'site,app';
      return await this.getSlideRepo().criarGenerico(limpo);
    } catch (e: any) { registrarErro('SlideService.criar', e, { dados }); this.handleError(e, 'SlideService.criar'); }
  }
  async atualizar(id: number, dados: any): Promise<SlideModel | null> {
    try {
      const existe = await this.getSlideRepo().buscarPorId(id);
      if (!existe) throw new Error('Slide não encontrado');
      const limpo = await this.validar(dados, true);
      return await this.getSlideRepo().atualizarGenerico(id, limpo);
    } catch (e: any) { registrarErro('SlideService.atualizar', e, { id }); this.handleError(e, 'SlideService.atualizar'); }
  }
  async deletar(id: number): Promise<boolean> {
    try {
      const existe = await this.getSlideRepo().buscarPorId(id);
      if (!existe) throw new Error('Slide não encontrado');
      return await this.getSlideRepo().deletarPorId(id);
    } catch (e: any) { this.handleError(e, 'SlideService.deletar'); }
  }
}
