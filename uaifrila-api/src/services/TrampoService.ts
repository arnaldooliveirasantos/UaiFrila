
import { TrampoRepository } from '../repositories/TrampoRepository';
import { CandidaturaRepository } from '../repositories/CandidaturaRepository';
import { TrampoTurnoRepository } from '../repositories/TrampoTurnoRepository';
import { VagaRepository } from '../repositories/VagaRepository';
import { TrampoModel } from '../models/TrampoModel';
import { BaseService } from './BaseService';
import { registrarErro } from '../utils/registrarErro';

export class TrampoService extends BaseService<TrampoModel> {
  protected repository: TrampoRepository;
  private candidaturaRepo = new CandidaturaRepository();
  private trampoTurnoRepo = new TrampoTurnoRepository();
  private vagaRepo = new VagaRepository();

  constructor() {
    super();
    this.repository = new TrampoRepository();
  }

  async listarPorUsuario(usuarioId: number): Promise<TrampoModel[]> {
    try {
      if (!usuarioId) throw new Error('Usuário ID obrigatório');
      return await this.repository.listarPorUsuario(usuarioId);
    } catch (e: any) {
      this.handleError(e, 'TrampoService.listarPorUsuario');
    }
  }

  async meusTrampos(usuarioId: number): Promise<TrampoModel[]> {
    return this.listarPorUsuario(usuarioId);
  }

  async iniciar(id: number): Promise<TrampoModel | null> {
    try {
      return await this.atualizar(id, { status: 'EM_ANDAMENTO', dataInicio: new Date() });
    } catch (e: any) {
      this.handleError(e, 'TrampoService.iniciar');
    }
  }

  async finalizar(id: number): Promise<TrampoModel | null> {
    try {
      return await this.atualizar(id, { status: 'FINALIZADO', dataFim: new Date() });
    } catch (e: any) {
      this.handleError(e, 'TrampoService.finalizar');
    }
  }
  // Criar trampo direto (rota POST /api/trampos) ou pelo aceite da candidatura.
  // ANTES: chamava this.criar(...) de novo -> recursao infinita, nunca inseria.
  // AGORA: insere de verdade via repository. Idempotente: se ja existir trampo
  // para vaga+freela, devolve o existente (aceitar duas vezes nao duplica).
  async criar(dados: any): Promise<TrampoModel> {
    try {
      const vagaId = Number(dados.vaga_id ?? dados.vagaId);
      const freelaId = Number(dados.freela_id ?? dados.freelaId);
      const contratanteId = Number(dados.contratante_id ?? dados.contratanteId);
      if (!vagaId || !freelaId || !contratanteId) throw new Error('vaga_id, freela_id e contratante_id sao obrigatorios');
      const existente = await this.repository.buscarRawPorVagaEFreela(vagaId, freelaId);
      if (existente) return new TrampoModel(existente);
      const vaga = await this.vagaRepo.buscarDatasPorId(vagaId);
      const criado = await this.repository.criarGenerico({ vaga_id: vagaId, freela_id: freelaId, contratante_id: contratanteId, status: dados.status || 'ACEITO', data_inicio: vaga?.data_inicio || null, data_fim: vaga?.data_fim || null });
      return criado as TrampoModel;
    } catch (e: any) { this.handleError(e, 'TrampoService.criar'); }
  }
  // Trampo + turnos + acerto de uma candidatura (usado em Meus Trampos).
  async buscarPorCandidatura(candidaturaId: number, usuarioId: number): Promise<any> {
    if (!Number.isInteger(candidaturaId) || candidaturaId <= 0) {
      throw Object.assign(new Error('candidaturaId inválido'), { status: 400 });
    }
    const cand = await this.candidaturaRepo.buscarRawPorId(candidaturaId);
    if (!cand) throw Object.assign(new Error('Candidatura não encontrada'), { status: 404 });
    const freelaId = Number(cand.freela_id || cand.usuario_id);
    if (freelaId !== Number(usuarioId)) {
      // Dono da vaga: permite ver tambem (contratante_id vem da vaga).
      const contratanteId = await this.vagaRepo.buscarContratanteIdPorId(Number(cand.vaga_id));
      if (Number(contratanteId) !== Number(usuarioId)) {
        throw Object.assign(new Error('Você não participa deste trampo'), { status: 403 });
      }
    }
    const trampoRaw = await this.repository.buscarRawPorVagaEFreela(Number(cand.vaga_id), freelaId);
    if (!trampoRaw) return { trampo: null, turnos: [], valor_a_pagar: 0 };
    // Codigo de inicio/fim e sensivel (TrampoModel marca hidden/mask):
    // nao vai na resposta desta rota.
    const { codigo_inicio, codigo_fim, ...trampo } = trampoRaw;
    const turnosRaw = await this.trampoTurnoRepo.listarRawPorTrampo(Number(trampo.id));
    const turnos = turnosRaw.map((x: any) => ({ ...x, data: x.data instanceof Date ? x.data.toISOString().slice(0, 10) : String(x.data).slice(0, 10) }));
    // Mesma regra do resumo de acerto (TrampoTurnoService.resumoPagamento):
    // servico + transporte dos turnos concluidos/confirmados.
    const valor_a_pagar = turnos
      .filter((x: any) => ['CONCLUIDO', 'CONFIRMADO', 'AGUARDANDO_CONFIRMACAO'].includes(String(x.status).toUpperCase()))
      .reduce((s: number, x: any) => s + Number(x.valor_servico || 0) + Number(x.valor_transporte || 0), 0);
    return { trampo, turnos, valor_a_pagar };
  }
  // FASE 4: freela confirma que vai (24h antes do trampo). Só quem participa.
  async confirmarPresenca(id: number, usuarioId: number): Promise<any> {
    const trampo = await this.repository.buscarComTituloVaga(id);
    if (!trampo) throw new Error('Trampo não encontrado');
    if (Number(trampo.freela_id) !== Number(usuarioId) && Number(trampo.contratante_id) !== Number(usuarioId)) throw new Error('Você não participa deste trampo');
    if (trampo.presenca_confirmada_em) return { trampo_id: id, presenca_confirmada_em: trampo.presenca_confirmada_em, ja_confirmada: true };
    const atualizado = await this.repository.confirmarPresenca(id);
    const outroId = Number(trampo.freela_id) === Number(usuarioId) ? Number(trampo.contratante_id) : Number(trampo.freela_id);
    try {
      const { NotificacaoService } = await import('./NotificacaoService');
      await new NotificacaoService().criarNotificacao({ usuario_id: outroId, tipo: 'PRESENCA_CONFIRMADA', titulo: `Presença confirmada - Vaga #${trampo.vaga_id}`, mensagem: `Presença confirmada para "${trampo.titulo}".`, referencia_tipo: 'TRAMPO', referencia_id: id });
    } catch (e: any) { registrarErro('TrampoService.confirmarPresenca.notificacao', e, { trampoId: id }); }
    return { ...atualizado, ja_confirmada: false };
  }

  async listarTodos(): Promise<TrampoModel[]> {
    try { return await this.listar(); }
    catch (e: any) { this.handleError(e, 'TrampoService.listarTodos'); }
  }
}
