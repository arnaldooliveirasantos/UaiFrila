import "reflect-metadata";
import express from "express";
import cors from "cors";
import { Pool } from "pg";
import jwt from "jsonwebtoken";
import { BaseRepository } from "./repositories/BaseRepository";
import { registrarErro } from "./utils/registrarErro";

import { AuthController } from "./controllers/AuthController";
import { SolicitarCodigoController } from "./controllers/SolicitarCodigoController";
import { ValidarCodigoController } from "./controllers/ValidarCodigoController";
import { UsuarioController } from "./controllers/UsuarioController";
import { VagaController } from "./controllers/VagaController";
import { VagaTurnoController } from "./controllers/VagaTurnoController";
import { CidadeController } from "./controllers/CidadeController";
import { EstadoController } from "./controllers/EstadoController";
import { EnderecoController } from "./controllers/EnderecoController";
import { CandidaturaController } from "./controllers/CandidaturaController";
import { TrampoController } from "./controllers/TrampoController";
import { TransacaoController } from "./controllers/TransacaoController";
import { AvaliacaoController } from "./controllers/AvaliacaoController";
import { VariavelSistemaController } from "./controllers/VariavelSistemaController";
import { ExpansaoCidadeController } from "./controllers/ExpansaoCidadeController";
import { PermissaoController } from "./controllers/PermissaoController";
import { GanhosController } from "./controllers/GanhosController";
import { CategoriaFuncaoController } from "./controllers/CategoriaFuncaoController";
import { UsuarioFuncaoController } from "./controllers/UsuarioFuncaoController";
import { UsuarioPixController } from "./controllers/UsuarioPixController";
import { PaisController } from "./controllers/PaisController";
import { TipoUsuarioController } from "./controllers/TipoUsuarioController";
import { StatusUsuarioController } from "./controllers/StatusUsuarioController";
import { FuncaoController } from "./controllers/FuncaoController";
import { TipoEnderecoController } from "./controllers/TipoEnderecoController";
import { ConversaController } from "./controllers/ConversaController";
import { MensagemController } from "./controllers/MensagemController";
import { NotificacaoController } from "./controllers/NotificacaoController";
import { VagaTemplateController } from "./controllers/VagaTemplateController";
import { PagamentoController } from "./controllers/PagamentoController";
import { ProvedorPagamentoController } from "./controllers/ProvedorPagamentoController";
import { SlideController } from "./controllers/SlideController"; // Slides da landing (Modelo B web / Modelo C app).
import { AcaoBotaoController } from "./controllers/AcaoBotaoController"; // Acoes do botao dos slides (tabela slide_acoes_botao).
import { PixValidacaoController } from "./controllers/PixValidacaoController";
import { RepasseController } from "./controllers/RepasseController";
import { TrampoTurnoController } from "./controllers/TrampoTurnoController";

import { EnderecoVagaController } from "./controllers/EnderecoVagaController";

const JWT_SECRET = process.env.JWT_SECRET || "uaifrila-secret-2024";
let globalPool: Pool | null = null;

export function setAuthPool(pool: Pool) {
  globalPool = pool;
}

export function authMiddleware(req: any, res: any, next: any) {
  const header = req.headers.authorization;
  if (!header)
    return res
      .status(401)
      .json({ success: false, message: "Token não fornecido" });
  const token = header.replace("Bearer ", "");
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    if (globalPool) {
      globalPool
        .query(
          `SELECT u.id, u.email, u.tipo_usuario_id, tu.chave as tipo_chave, tu.nivel_permissao FROM usuarios u LEFT JOIN tipos_usuario tu ON tu.id = u.tipo_usuario_id WHERE u.id = $1 LIMIT 1`,
          [decoded.id],
        )
        .then((result: any) => {
          if (result.rows && result.rows[0]) {
            const row = result.rows[0];
            req.usuario = {
              id: row.id,
              email: row.email,
              tipoUsuarioId: row.tipo_usuario_id,
              tipoChave: row.tipo_chave,
              tipo_chave: row.tipo_chave,
              nivelPermissao: row.nivel_permissao,
              nivel_permissao: row.nivel_permissao,
              isAdmin:
                (row.nivel_permissao || 0) >= 80 ||
                ["ADMIN", "SUPER_ADMIN"].includes(
                  (row.tipo_chave || "").toUpperCase(),
                ),
            };
            next();
          } else {
            return res
              .status(401)
              .json({ success: false, message: "Usuario nao encontrado" });
          }
        })
        .catch((e: any) => {
          registrarErro('App.authMiddleware.validarUsuario', e);
          return res.status(401).json({ success: false, message: "Falha ao validar usuario" });
        });
      return;
    }
    return res.status(401).json({ success: false, message: "Token invalido" });
  } catch {
    return res.status(401).json({ success: false, message: "Token inválido" });
  }
}

export function optionalAuthMiddleware(req: any, _res: any, next: any) {
  const header = req.headers.authorization;
  if (header) {
    try {
      const token = header.replace("Bearer ", "");
      const decoded: any = jwt.verify(token, JWT_SECRET);
      req.usuario = decoded;
    } catch (e: any) { registrarErro('App.optionalAuthMiddleware.tokenInvalido', e); }
  }
  next();
}

export class App {
  public expressApp: express.Application;
  private pool: Pool;
  constructor() {
    this.expressApp = express();
    const databaseUrl = process.env.DATABASE_URL;
    if (databaseUrl) {
      this.pool = new Pool({
        connectionString: databaseUrl,
        ssl:
          process.env.NODE_ENV === "production"
            ? { rejectUnauthorized: false }
            : false,
      });
    } else {
      this.pool = new Pool({
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "postgres",
        host: process.env.DB_HOST || "localhost",
        port: parseInt(process.env.DB_PORT || "5432"),
        database: process.env.DB_NAME || "uaifrila",
      });
    }
    BaseRepository.setPool(this.pool);
    setAuthPool(this.pool);
    globalPool = this.pool;
    this.expressApp.use(cors());
    // Webhook: o HMAC do provedor é calculado sobre os BYTES exatos do corpo.
    // Sem `verify`, o express.json() descartava o corpo bruto e o controller caía
    // no JSON.stringify — que reordena/re-espaça o JSON e invalida a assinatura.
    // Resultado: webhook rejeitado e pagamento travado em AGUARDANDO_PAGAMENTO.
    this.expressApp.use(
      express.json({
        limit: "10mb",
        verify: (req: any, _res, buf) => {
          req.rawBody = buf.toString("utf8");
        },
      }),
    );
    this.routes();
  }
  public getApp() {
    return this.expressApp;
  }
  private routes() {
    const authCtrl: any = new AuthController();
    const solicitarCtrl: any = new SolicitarCodigoController();
    const validarCtrl: any = new ValidarCodigoController();
    const usuarioCtrl: any = new UsuarioController();
    const vagaCtrl: any = new VagaController();
    const vagaTurnoCtrl: any = new VagaTurnoController();
    const cidadeCtrl: any = new CidadeController();
    const estadoCtrl: any = new EstadoController();
    const enderecoCtrl: any = new EnderecoController();
    const enderecoVagaCtrl: any = new EnderecoVagaController();
    const candidaturaCtrl: any = new CandidaturaController();
    const trampoCtrl: any = new TrampoController();
    const transacaoCtrl: any = new TransacaoController();
    const avaliacaoCtrl: any = new AvaliacaoController();
    const paisCtrl: any = PaisController ? new PaisController() : null;
    const tipoUsuarioCtrl: any = TipoUsuarioController
      ? new TipoUsuarioController()
      : null;
    const statusUsuarioCtrl: any = StatusUsuarioController
      ? new StatusUsuarioController()
      : null;
    const funcaoCtrl: any = FuncaoController ? new FuncaoController() : null;
    const tipoEnderecoCtrl: any = TipoEnderecoController
      ? new TipoEnderecoController()
      : null;
    const variavelCtrl: any = new VariavelSistemaController();
    const expansaoCtrl: any = new ExpansaoCidadeController();
    const permissaoCtrl: any = new PermissaoController();
    const ganhosCtrl: any = new GanhosController();
    const categoriaFuncaoCtrl: any = new CategoriaFuncaoController();
    const usuarioFuncaoCtrl: any = new UsuarioFuncaoController();
    const usuarioPixCtrl: any = new UsuarioPixController();
    const conversaCtrl: any = new ConversaController();
    const mensagemCtrl: any = new MensagemController();
    const notificacaoCtrl: any = new NotificacaoController();
    const vagaTemplateCtrl: any = new VagaTemplateController();
    const pagamentoCtrl: any = new PagamentoController();
    const provedorPagamentoCtrl: any = new ProvedorPagamentoController();
    const slideCtrl: any = new SlideController();
    const acaoBotaoCtrl: any = new AcaoBotaoController();
    const pixValidacaoCtrl: any = new PixValidacaoController();
    const repasseCtrl: any = new RepasseController();
    const trampoTurnoCtrl: any = new TrampoTurnoController();
    this.expressApp.post("/api/auth/register", (req, res) =>
      authCtrl.register(req, res),
    );
    this.expressApp.post("/api/auth/login", (req, res) =>
      authCtrl.login(req, res),
    );
    // SEM MOCK: login por código vai DIRETO para os controllers REAIS, não passa pelo AuthController.
    // ANTES: authCtrl.solicitarCodigo/validarCodigo eram mock ({ message: 'Código enviado (mock)' }) -
    // o front recebia "sucesso" falso, sem código no banco, sem token, sem usuário.
    // O AuthController também foi corrigido para delegar, mas a rota direta é a garantia:
    // mesmo que alguém volte a colar o mock no AuthController, a rota não usa ele.
    this.expressApp.post("/api/auth/solicitar-codigo", (req, res) =>
      solicitarCtrl.solicitarCodigo(req, res),
    );
    this.expressApp.post("/api/auth/validar-codigo", (req, res) =>
      validarCtrl.validarCodigo(req, res),
    );
    this.expressApp.post("/api/auth/reenviar-codigo", (req, res) =>
      solicitarCtrl.reenviarCodigo(req, res),
    );

    // Pagamento (gross-up, escrow, reembolso). Webhook é PÚBLICO: assinatura HMAC validada no service.
    // O corpo bruto para HMAC é reconstruído no controller (JSON.stringify) — provedores que
    // exigem byte-a-byte devem enviar o webhook com Content-Type application/json canônico.
    this.expressApp.post("/api/pagamentos/webhook/:provedor", (req, res) =>
      pagamentoCtrl.webhook(req, res),
    );
    this.expressApp.post("/api/pagamentos", authMiddleware, (req, res) =>
      pagamentoCtrl.criar(req, res),
    );
    this.expressApp.get("/api/pagamentos/meus", authMiddleware, (req, res) =>
      pagamentoCtrl.meus(req, res),
    );
    this.expressApp.get(
      "/api/pagamentos/candidatura/:candidaturaId",
      authMiddleware,
      (req, res) => pagamentoCtrl.buscarPorCandidatura(req, res),
    );
    // Patch 22 — Bricks: resumo (totais Pix/cartão + economia) e public key do provedor ativo.
    this.expressApp.get(
      "/api/pagamentos/candidatura/:candidaturaId/resumo",
      authMiddleware,
      (req, res) => pagamentoCtrl.resumo(req, res),
    );
    this.expressApp.get(
      "/api/pagamentos/chave-publica",
      authMiddleware,
      (req, res) => pagamentoCtrl.chavePublica(req, res),
    );
    this.expressApp.post(
      "/api/pagamentos/:id/reembolsar",
      authMiddleware,
      (req, res) => pagamentoCtrl.reembolsar(req, res),
    );
    this.expressApp.post("/api/interno/pagamentos/processar", (req, res) =>
      pagamentoCtrl.processarJobs(req, res),
    );
    // Provedores (admin): segredos criptografados na entrada, mascarados na saída.
    this.expressApp.get(
      "/api/admin/provedores-pagamento",
      authMiddleware,
      (req, res) => provedorPagamentoCtrl.listar(req, res),
    );
    this.expressApp.put(
      "/api/admin/provedores-pagamento/:provedor",
      authMiddleware,
      (req, res) => provedorPagamentoCtrl.atualizar(req, res),
    );
    this.expressApp.post(
      "/api/admin/provedores-pagamento/:provedor/ativar",
      authMiddleware,
      (req, res) => provedorPagamentoCtrl.ativar(req, res),
    );
    // Slides da landing (ADMIN): criar/editar/excluir. O controller exige
    // ADMIN ou SUPER_ADMIN (checkRole). Segue o mesmo padrao das rotas de
    // provedores acima: authMiddleware por rota.
    this.expressApp.get(
      "/api/admin/slides",
      authMiddleware,
      (req, res) => slideCtrl.listarAdmin(req, res),
    );
    this.expressApp.post(
      "/api/admin/slides",
      authMiddleware,
      (req, res) => slideCtrl.criar(req, res),
    );
    this.expressApp.put(
      "/api/admin/slides/:id",
      authMiddleware,
      (req, res) => slideCtrl.atualizar(req, res),
    );
    this.expressApp.delete(
      "/api/admin/slides/:id",
      authMiddleware,
      (req, res) => slideCtrl.deletar(req, res),
    );
    // Acoes do botao dos slides (ADMIN): listar tudo (inclusive
    // inativas) e editar rotulo/destinos. O controller exige ADMIN
    // ou SUPER_ADMIN (checkRole). authMiddleware por rota, igual
    // as rotas admin de slides acima.
    this.expressApp.get(
      "/api/admin/slides/acoes",
      authMiddleware,
      (req, res) => acaoBotaoCtrl.listarAdmin(req, res),
    );
    this.expressApp.put(
      "/api/admin/slides/acoes/:id",
      authMiddleware,
      (req, res) => acaoBotaoCtrl.atualizar(req, res),
    );
    // Pix de terceiro: confirmação por e-mail (token 6 dígitos).
    this.expressApp.post(
      "/api/usuario/pix/validar",
      authMiddleware,
      (req, res) => pixValidacaoCtrl.confirmar(req, res),
    );

    // Trampo-turnos (rotas que faltavam: o controller existia sem registro no App).
    this.expressApp.get(
      "/api/trampo-turnos/trampo/:trampoId",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.listarPorTrampo(req, res),
    );
    this.expressApp.post(
      "/api/trampo-turnos/trampo/:trampoId/gerar",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.gerar(req, res),
    );
    this.expressApp.get(
      "/api/trampo-turnos/trampo/:trampoId/resumo",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.resumo(req, res),
    );
    this.expressApp.put(
      "/api/trampo-turnos/:id/checkin",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.checkin(req, res),
    );
    this.expressApp.put(
      "/api/trampo-turnos/:id/checkout",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.checkout(req, res),
    );
    this.expressApp.put(
      "/api/trampo-turnos/:id/falta",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.falta(req, res),
    );
    this.expressApp.put(
      "/api/trampo-turnos/:id/confirmar",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.confirmar(req, res),
    );
    this.expressApp.put(
      "/api/trampos/:trampoId/turnos/cancelar-restantes",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.cancelarRestantes(req, res),
    );

    // Repasses (worker, X-Worker-Secret).
    this.expressApp.post("/api/interno/repasses/processar", (req, res) =>
      repasseCtrl.processarJobs(req, res),
    );

    if (paisCtrl)
      this.expressApp.get("/api/paises", (req, res) =>
        paisCtrl.listar(req, res),
      );
    if (funcaoCtrl)
      this.expressApp.get("/api/funcoes", (req, res) =>
        funcaoCtrl.listar(req, res),
      );
    if (tipoEnderecoCtrl)
      this.expressApp.get("/api/tipos-endereco", (req, res) =>
        tipoEnderecoCtrl.listar(req, res),
      );
    this.expressApp.get("/api/estados", (req, res) =>
      estadoCtrl.listar(req, res),
    );
    this.expressApp.get("/api/estados/ativos", (req, res) =>
      estadoCtrl.listarAtivos(req, res),
    );
    this.expressApp.get("/api/estados/:sigla", (req, res) =>
      estadoCtrl.buscarPorSigla(req, res),
    );
    this.expressApp.get("/api/cidades/estado/:estadoId", (req, res) =>
      cidadeCtrl.listarPorEstado(req, res),
    );
    this.expressApp.get("/api/cidades/por-estado/:sigla", (req, res) =>
      cidadeCtrl.listarPorEstadoSigla(req, res),
    );
    // Cidades de selecao sao PUBLICAS (front chama com apiGetPublic, sem token).
    // ANTES ficavam DEPOIS do use('/api', authMiddleware) -> todo GET /cidades caia em 401
    // (CadastroEndereco, CidadeService, PainelConfiguracaoCidades). :id/POST/PUT/DELETE ficam protegidos abaixo.
    this.expressApp.get("/api/cidades", (req, res) =>
      cidadeCtrl.listar(req, res),
    );
    this.expressApp.get("/api/cidades/todas", (req, res) =>
      cidadeCtrl.listarTodas(req, res),
    );
    this.expressApp.get("/api/cidades/ativas", (req, res) =>
      cidadeCtrl.listarAtivas(req, res),
    );

    this.expressApp.get(
      "/api/vagas/abertas",
      optionalAuthMiddleware,
      (req, res) => vagaCtrl.listar(req, res),
    );

    // Slides da landing (PUBLICO): a landing do site e a tela inicial do app
    // leem sem token, antes do login e do cadastro. ?origem=site | app
    this.expressApp.get("/api/slides", (req, res) =>
      slideCtrl.listarPublicos(req, res),
    );

    // Acoes do botao (PUBLICO): a landing le o destino certo para a
    // origem dela. ?origem=site | app. Tem que ficar ANTES do
    // use("/api", authMiddleware) abaixo — igual ao GET /api/slides.
    // Sem esta rota, o GET /api/slides/acoes cai no authMiddleware
    // global e volta 401 (nenhuma rota publica casa, o middleware
    // rejeita por falta de token).
    this.expressApp.get("/api/slides/acoes", (req, res) =>
      acaoBotaoCtrl.listarPublicas(req, res),
    );

    // GET /api/tipos-usuario é PÚBLICO (tem que ficar ANTES do authMiddleware).
    // ANTES: só existia na linha 233, DEPOIS do `use('/api', authMiddleware)`.
    // O front chama com apiGetPublic (SEM token) via useTiposUsuario() no Perfil / Cadastro.
    // Resultado: GET /tipos-usuario -> 401, hook caía no fallback hardcoded (FREELA/CONTRATANTE/DUAL).
    // AGORA: GET público antes do middleware. POST continua protegido (depois do middleware).
    // Express casa a PRIMEIRA rota que bate, então esse GET público ganha do GET protegido de baixo.
    if (tipoUsuarioCtrl)
      this.expressApp.get("/api/tipos-usuario", (req, res) =>
        tipoUsuarioCtrl.listar(req, res),
      );

    this.expressApp.use("/api", authMiddleware);

    this.expressApp.get("/api/auth/me", (req, res) => authCtrl.me(req, res));
    this.expressApp.get("/api/usuarios", (req, res) =>
      usuarioCtrl.listar(req, res),
    );
    this.expressApp.get("/api/usuarios/freelas", (req, res) =>
      usuarioCtrl.listarFreelas(req, res),
    );
    this.expressApp.get("/api/usuarios/:id/completo", (req, res) =>
      usuarioCtrl.buscarPorIdCompleto(req, res),
    );
    this.expressApp.get("/api/usuarios/:id", (req, res) =>
      usuarioCtrl.buscarPorId(req, res),
    );
    this.expressApp.put("/api/usuarios/:id", (req, res) =>
      usuarioCtrl.atualizar(req, res),
    );
    this.expressApp.delete("/api/usuarios/:id", (req, res) =>
      usuarioCtrl.deletar(req, res),
    );

    this.expressApp.get("/api/cidades/:id", (req, res) =>
      cidadeCtrl.buscarPorId(req, res),
    );
    this.expressApp.post("/api/cidades", (req, res) =>
      cidadeCtrl.criar(req, res),
    );
    this.expressApp.put("/api/cidades/:id", (req, res) =>
      cidadeCtrl.atualizar(req, res),
    );
    this.expressApp.delete("/api/cidades/:id", (req, res) =>
      cidadeCtrl.deletar(req, res),
    );

    this.expressApp.get("/api/estados/todos", (req, res) =>
      estadoCtrl.listarTodos(req, res),
    );
    this.expressApp.get("/api/estados/id/:id", (req, res) =>
      estadoCtrl.buscarPorId(req, res),
    );
    this.expressApp.post("/api/estados", (req, res) =>
      estadoCtrl.criar(req, res),
    );
    this.expressApp.put("/api/estados/:id", (req, res) =>
      estadoCtrl.atualizar(req, res),
    );
    this.expressApp.delete("/api/estados/:id", (req, res) =>
      estadoCtrl.deletar(req, res),
    );

    this.expressApp.get("/api/enderecos/meus", (req, res) =>
      enderecoCtrl.meusEnderecos(req, res),
    );
    this.expressApp.get("/api/enderecos/ativo", (req: any, res: any) => {
      if (enderecoCtrl.buscarAtivo) return enderecoCtrl.buscarAtivo(req, res);
      return enderecoCtrl.meusEnderecos(req, res);
    });
    this.expressApp.get("/api/enderecos/usuario/:usuarioId", (req, res) =>
      enderecoCtrl.listarPorUsuario(req, res),
    );
    this.expressApp.get("/api/enderecos/todos", (req, res) =>
      enderecoCtrl.listarTodos(req, res),
    );
    this.expressApp.get("/api/enderecos/:id", (req, res) =>
      enderecoCtrl.buscarPorId(req, res),
    );
    this.expressApp.post("/api/enderecos", (req, res) =>
      enderecoCtrl.criar(req, res),
    );
    this.expressApp.put("/api/enderecos/:id", (req, res) =>
      enderecoCtrl.atualizar(req, res),
    );
    this.expressApp.put("/api/enderecos/:id/ativo", (req, res) =>
      enderecoCtrl.definirAtivo(req, res),
    );
    this.expressApp.delete("/api/enderecos/:id", (req, res) =>
      enderecoCtrl.deletar(req, res),
    );

    this.expressApp.post("/api/enderecos-vaga", (req, res) =>
      enderecoVagaCtrl.vincular(req, res),
    );
    this.expressApp.post("/api/enderecos/vincular-vaga", (req, res) =>
      enderecoVagaCtrl.vincular(req, res),
    );
    this.expressApp.get("/api/enderecos-vaga/vaga/:vagaId", (req, res) =>
      enderecoVagaCtrl.listarPorVaga(req, res),
    );
    this.expressApp.get("/api/enderecos/vaga/:vagaId", (req, res) =>
      enderecoVagaCtrl.listarPorVaga(req, res),
    );
    this.expressApp.get(
      "/api/enderecos-vaga/endereco/:enderecoId",
      (req, res) => enderecoVagaCtrl.listarPorEndereco(req, res),
    );
    this.expressApp.get("/api/enderecos-vaga", (req, res) =>
      enderecoVagaCtrl.listar(req, res),
    );
    this.expressApp.delete("/api/enderecos-vaga", (req, res) =>
      enderecoVagaCtrl.desvincular(req, res),
    );

    // VAGAS - ORDEM FIXA
    // (a rota pública /api/vagas/abertas já está acima, antes do authMiddleware —
    //  a duplicata que estava aqui nunca executava, pois o Express casa a primeira.)
    this.expressApp.get("/api/vagas/minhas", (req, res) =>
      vagaCtrl.minhasVagas(req, res),
    );
    // Removido: /api/vagas/minhas-publicadas (regra do projeto — só /api/vagas/minhas).
    this.expressApp.get("/api/vagas/todas", (req, res) =>
      vagaCtrl.listarTodas(req, res),
    );
    this.expressApp.get("/api/vagas/contratante/:contratanteId", (req, res) =>
      vagaCtrl.listarPorContratante(req, res),
    );
    this.expressApp.post("/api/vagas/calcular", (req, res) =>
      vagaCtrl.calcular
        ? vagaCtrl.calcular(req, res)
        : res.json({ success: true, calculo: {} }),
    );
    this.expressApp.post("/api/vagas/criar", (req, res) =>
      vagaCtrl.criar(req, res),
    );
    this.expressApp.post("/api/vagas", (req, res) => vagaCtrl.criar(req, res));
    // Turnos da vaga (agenda: dias + periodos + valor por turno)
    this.expressApp.get("/api/vagas/:vagaId/turnos", (req, res) =>
      vagaTurnoCtrl.listarPorVaga(req, res),
    );
    this.expressApp.get("/api/vagas/:vagaId/turnos/resumo", (req, res) =>
      vagaTurnoCtrl.resumo(req, res),
    );
    this.expressApp.put("/api/vagas/:vagaId/turnos", (req, res) =>
      vagaTurnoCtrl.substituirAgenda(req, res),
    );
    this.expressApp.post("/api/vagas/:vagaId/turnos", (req, res) =>
      vagaTurnoCtrl.criar(req, res),
    );
    this.expressApp.put("/api/vagas/turnos/:id", (req, res) =>
      vagaTurnoCtrl.atualizar(req, res),
    );
    this.expressApp.delete("/api/vagas/turnos/:id", (req, res) =>
      vagaTurnoCtrl.deletar(req, res),
    );
    this.expressApp.get("/api/vagas/:id", (req, res) =>
      vagaCtrl.buscarPorId(req, res),
    );
    this.expressApp.put("/api/vagas/:id", (req, res) =>
      vagaCtrl.atualizar(req, res),
    );
    this.expressApp.delete("/api/vagas/:id", (req, res) =>
      vagaCtrl.deletar(req, res),
    );
    this.expressApp.put("/api/vagas/:id/fechar", (req, res) =>
      vagaCtrl.fecharVaga(req, res),
    );
    this.expressApp.put("/api/vagas/:id/cancelar", (req, res) =>
      vagaCtrl.cancelarVaga(req, res),
    );

    this.expressApp.get("/api/candidaturas/minhas", (req, res) =>
      candidaturaCtrl.minhasCandidaturas(req, res),
    );
    this.expressApp.get("/api/candidaturas/vaga/:vagaId", (req, res) =>
      candidaturaCtrl.listarPorVaga(req, res),
    );
    this.expressApp.get("/api/candidaturas/todas", (req, res) =>
      candidaturaCtrl.listarTodas(req, res),
    );
    this.expressApp.post("/api/candidaturas", (req, res) =>
      candidaturaCtrl.candidatar(req, res),
    );
    // Fases 1: seleção em lote, confirmar/recusar seleção, visto, resumo, prazos.
    // (Ordem importa: rotas literais antes de /api/candidaturas/:id/...)
    this.expressApp.post("/api/candidaturas/processar-prazos", (req, res) =>
      candidaturaCtrl.processarPrazos(req, res),
    );
    this.expressApp.post(
      "/api/candidaturas/vaga/:vagaId/selecionar",
      (req, res) => candidaturaCtrl.selecionarEmLote(req, res),
    );
    this.expressApp.get("/api/candidaturas/vaga/:vagaId/selecao", (req, res) =>
      candidaturaCtrl.resumoSelecao(req, res),
    );
    this.expressApp.post(
      "/api/candidaturas/:id/confirmar-selecao",
      (req, res) => candidaturaCtrl.confirmarSelecao(req, res),
    );
    this.expressApp.post("/api/candidaturas/:id/recusar-selecao", (req, res) =>
      candidaturaCtrl.recusarSelecao(req, res),
    );
    this.expressApp.post("/api/candidaturas/:id/recusar", (req, res) =>
      candidaturaCtrl.recusar(req, res),
    );
    this.expressApp.post("/api/candidaturas/:id/cancelar", (req, res) =>
      candidaturaCtrl.cancelar(req, res),
    );
    this.expressApp.post("/api/candidaturas/:id/visto", (req, res) =>
      candidaturaCtrl.marcarVisto(req, res),
    );
    this.expressApp.put("/api/candidaturas/:id/status", (req, res) =>
      candidaturaCtrl.atualizarStatus(req, res),
    );
    this.expressApp.delete("/api/candidaturas/:id", (req, res) =>
      candidaturaCtrl.deletar(req, res),
    );

    this.expressApp.get("/api/trampos/meus", (req, res) =>
      trampoCtrl.meusTrampos(req, res),
    );
    this.expressApp.get("/api/trampos/todos", (req, res) =>
      trampoCtrl.listarTodos(req, res),
    );
    this.expressApp.get("/api/trampos/:id", (req, res) =>
      trampoCtrl.buscarPorId(req, res),
    );
    this.expressApp.post("/api/trampos", (req, res) =>
      trampoCtrl.criar(req, res),
    );
    this.expressApp.put("/api/trampos/:id", (req, res) =>
      trampoCtrl.atualizar(req, res),
    );
    this.expressApp.post("/api/trampos/:id/iniciar", (req, res) =>
      trampoCtrl.iniciar(req, res),
    );
    this.expressApp.post("/api/trampos/:id/confirmar-presenca", (req, res) =>
      trampoCtrl.confirmarPresenca(req, res),
    );
    this.expressApp.post("/api/trampos/:id/finalizar", (req, res) =>
      trampoCtrl.finalizar(req, res),
    );

    this.expressApp.get("/api/transacoes/minhas", (req, res) =>
      transacaoCtrl.minhasTransacoes(req, res),
    );
    this.expressApp.get("/api/transacoes/todas", (req, res) =>
      transacaoCtrl.listarTodas(req, res),
    );
    this.expressApp.get("/api/transacoes/:id", (req, res) =>
      transacaoCtrl.buscarPorId(req, res),
    );
    this.expressApp.post("/api/transacoes", (req, res) =>
      transacaoCtrl.criar(req, res),
    );
    this.expressApp.put("/api/transacoes/:id/status", (req, res) =>
      transacaoCtrl.atualizarStatus(req, res),
    );

    this.expressApp.get("/api/avaliacoes", (req, res) =>
      avaliacaoCtrl.listar(req, res),
    );
    this.expressApp.get("/api/avaliacoes/avaliado/:avaliadoId", (req, res) =>
      avaliacaoCtrl.listarPorAvaliado(req, res),
    );
    this.expressApp.get("/api/avaliacoes/minhas", (req, res) =>
      avaliacaoCtrl.minhasAvaliacoes(req, res),
    );
    this.expressApp.get("/api/avaliacoes/pendentes", (req, res) =>
      avaliacaoCtrl.pendentes(req, res),
    );
    this.expressApp.post("/api/avaliacoes", (req, res) =>
      avaliacaoCtrl.criar(req, res),
    );
    this.expressApp.delete("/api/avaliacoes/:id", (req, res) =>
      avaliacaoCtrl.deletar(req, res),
    );

    if (tipoUsuarioCtrl) {
      this.expressApp.post("/api/tipos-usuario", (req, res) =>
        tipoUsuarioCtrl.criar(req, res),
      );
    }
    if (statusUsuarioCtrl)
      this.expressApp.get("/api/status-usuario", (req, res) =>
        statusUsuarioCtrl.listar(req, res),
      );
    if (tipoEnderecoCtrl)
      this.expressApp.get("/api/tipos-endereco/todos", (req, res) =>
        tipoEnderecoCtrl.listarTodos(req, res),
      );

    this.expressApp.get("/api/variaveis", (req, res) =>
      variavelCtrl.listar(req, res),
    );
    this.expressApp.get("/api/variaveis/categoria/:categoria", (req, res) =>
      variavelCtrl.listarPorCategoria(req, res),
    );
    this.expressApp.get("/api/variaveis/:chave", (req, res) =>
      variavelCtrl.buscarPorChave(req, res),
    );
    this.expressApp.put("/api/variaveis/:chave", (req, res) =>
      variavelCtrl.atualizarPorChave(req, res),
    );

    this.expressApp.post("/api/expansao/solicitar", (req, res) =>
      expansaoCtrl.solicitar(req, res),
    );
    this.expressApp.get("/api/expansao", (req, res) =>
      expansaoCtrl.listar(req, res),
    );
    this.expressApp.get("/api/expansao/status/:status", (req, res) =>
      expansaoCtrl.listarPorStatus(req, res),
    );
    this.expressApp.get("/api/expansao/dashboard", (req, res) =>
      expansaoCtrl.dashboard(req, res),
    );
    this.expressApp.put("/api/expansao/:id/status", (req, res) =>
      expansaoCtrl.atualizarStatus(req, res),
    );
    this.expressApp.delete("/api/expansao/:id", (req, res) =>
      expansaoCtrl.deletar(req, res),
    );

    this.expressApp.get("/api/ganhos/meus", (req, res) =>
      ganhosCtrl.meusGanhos(req, res),
    );
    // Dados PIX do usuário logado - CORRIGIDO: rotas não existiam, DadosPix.tsx chamava e tomava 404.
    // Padrão do arquivo: depois do use('/api', authMiddleware), sem authMiddleware por rota.
    this.expressApp.get("/api/usuario/pix", (req, res) =>
      usuarioPixCtrl.buscarMeu(req, res),
    );
    this.expressApp.get("/api/usuario/pix/historico", (req, res) =>
      usuarioPixCtrl.listarHistorico(req, res),
    );
    this.expressApp.post("/api/usuario/pix", (req, res) =>
      usuarioPixCtrl.salvar(req, res),
    );
    this.expressApp.delete("/api/usuario/pix", (req, res) =>
      usuarioPixCtrl.excluir(req, res),
    );

    // Funções / categorias / experiência do freela
    this.expressApp.get("/api/categorias-funcao", (req, res) =>
      categoriaFuncaoCtrl.listar(req, res),
    );
    this.expressApp.get("/api/categorias-funcao/com-funcoes", (req, res) =>
      categoriaFuncaoCtrl.listarComFuncoes(req, res),
    );
    this.expressApp.get("/api/minhas-funcoes", (req, res) =>
      usuarioFuncaoCtrl.minhas(req, res),
    );
    this.expressApp.post("/api/minhas-funcoes", (req, res) =>
      usuarioFuncaoCtrl.salvar(req, res),
    );
    this.expressApp.delete("/api/minhas-funcoes/:funcaoId", (req, res) =>
      usuarioFuncaoCtrl.remover(req, res),
    );
    this.expressApp.get("/api/permissoes", (req, res) =>
      permissaoCtrl.listar(req, res),
    );
    this.expressApp.get("/api/permissoes/categorias", (req, res) =>
      permissaoCtrl.categorias(req, res),
    );
    this.expressApp.get("/api/permissoes/matriz", (req, res) =>
      permissaoCtrl.matriz(req, res),
    );
    this.expressApp.get("/api/permissoes/meu-tipo", (req, res) =>
      permissaoCtrl.meuTipo(req, res),
    );
    this.expressApp.post("/api/permissoes", (req, res) =>
      permissaoCtrl.criar(req, res),
    );
    this.expressApp.put("/api/permissoes/:id", (req, res) =>
      permissaoCtrl.atualizar(req, res),
    );

    this.expressApp.get("/api/conversas/minhas", (req, res) =>
      conversaCtrl.listarMinhas(req, res),
    );
    // Fase 3: templates de vaga (publicar em 30 segundos).
    this.expressApp.get("/api/vaga-templates", (req, res) =>
      vagaTemplateCtrl.listar(req, res),
    );
    // Notificacoes: existiam service/controller/tela, mas NENHUMA rota — a tela
    // sempre caia em erro e o sino do Navbar nunca tinha contador.
    this.expressApp.get("/api/notificacoes/minhas", (req, res) =>
      notificacaoCtrl.listarMinhas(req, res),
    );
    this.expressApp.get("/api/notificacoes/nao-lidas", (req, res) =>
      notificacaoCtrl.contarNaoLidas(req, res),
    );
    this.expressApp.put("/api/notificacoes/lidas/todas", (req, res) =>
      notificacaoCtrl.marcarTodasComoLidas(req, res),
    );
    this.expressApp.put("/api/notificacoes/:id/lida", (req, res) =>
      notificacaoCtrl.marcarComoLida(req, res),
    );
    this.expressApp.post("/api/conversas", (req, res) =>
      conversaCtrl.buscarOuCriar(req, res),
    );
    this.expressApp.get("/api/conversas/:conversaId/mensagens", (req, res) =>
      mensagemCtrl.listarPorConversa(req, res),
    );
    this.expressApp.post("/api/conversas/:conversaId/mensagens", (req, res) =>
      mensagemCtrl.enviar(req, res),
    );
    this.expressApp.post("/api/conversas/:conversaId/lida", (req, res) =>
      mensagemCtrl.marcarComoLida(req, res),
    );

    this.expressApp.get("/health", (_req, res) => res.json({ status: "ok" }));
    this.expressApp.get("/api/health", (_req, res) =>
      res.json({ status: "ok" }),
    );
  }
}

export default App;
export function getApp() {
  const inst = new App();
  return inst.getApp();
}
