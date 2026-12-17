import express from "express";
import { authMiddleware, optionalAuthMiddleware } from "../middlewares/authMiddleware";

// Rotas registradas ANTES do use('/api', authMiddleware), na mesma ordem
// em que estavam no App.ts: auth publico, pagamentos/provedores/repasses/
// trampo-turnos com auth por rota (webhook e internos publicos) e as
// consultas publicas de selecao (paises, funcoes, estados, cidades,
// vagas abertas, slides, tipos-usuario). A ordem importa: o Express
// casa a primeira rota que bate.
export function registrarRotasAntesDoAuthGlobal(app: express.Application, c: any) {
  const { authCtrl, solicitarCtrl, validarCtrl, usuarioCtrl, vagaCtrl, vagaTurnoCtrl, cidadeCtrl, estadoCtrl, enderecoCtrl, enderecoVagaCtrl, candidaturaCtrl, trampoCtrl, transacaoCtrl, avaliacaoCtrl, paisCtrl, tipoUsuarioCtrl, statusUsuarioCtrl, funcaoCtrl, tipoEnderecoCtrl, variavelCtrl, expansaoCtrl, permissaoCtrl, ganhosCtrl, categoriaFuncaoCtrl, usuarioFuncaoCtrl, usuarioPixCtrl, conversaCtrl, mensagemCtrl, notificacaoCtrl, vagaTemplateCtrl, pagamentoCtrl, provedorPagamentoCtrl, slideCtrl, pixValidacaoCtrl, repasseCtrl, trampoTurnoCtrl, acaoBotaoCtrl, cancelarCadastroCtrl } = c;
    app.post("/api/auth/register", (req, res) =>
      authCtrl.register(req, res),
    );
    app.post("/api/auth/login", (req, res) =>
      authCtrl.login(req, res),
    );
    // SEM MOCK: login por código vai DIRETO para os controllers REAIS, não passa pelo AuthController.
    // ANTES: authCtrl.solicitarCodigo/validarCodigo eram mock ({ message: 'Código enviado (mock)' }) -
    // o front recebia "sucesso" falso, sem código no banco, sem token, sem usuário.
    // O AuthController também foi corrigido para delegar, mas a rota direta é a garantia:
    // mesmo que alguém volte a colar o mock no AuthController, a rota não usa ele.
    app.post("/api/auth/solicitar-codigo", (req, res) =>
      solicitarCtrl.solicitarCodigo(req, res),
    );
    app.post("/api/auth/validar-codigo", (req, res) =>
      validarCtrl.validarCodigo(req, res),
    );
    app.post("/api/auth/reenviar-codigo", (req, res) =>
      solicitarCtrl.reenviarCodigo(req, res),
    );
    // Cancelar cadastro pendente: controller existia sem rota registrada
    // (web e app chamavam e recebiam 404). Publico, valida email+codigo.
    app.post("/api/auth/cancelar-cadastro", (req, res) =>
      cancelarCadastroCtrl.cancelarCadastro(req, res),
    );

    // Pagamento (gross-up, escrow, reembolso). Webhook é PÚBLICO: assinatura HMAC validada no service.
    // O corpo bruto para HMAC é reconstruído no controller (JSON.stringify) — provedores que
    // exigem byte-a-byte devem enviar o webhook com Content-Type application/json canônico.
    app.post("/api/pagamentos/webhook/:provedor", (req, res) =>
      pagamentoCtrl.webhook(req, res),
    );
    app.post("/api/pagamentos", authMiddleware, (req, res) =>
      pagamentoCtrl.criar(req, res),
    );
    app.get("/api/pagamentos/meus", authMiddleware, (req, res) =>
      pagamentoCtrl.meus(req, res),
    );
    app.get(
      "/api/pagamentos/candidatura/:candidaturaId",
      authMiddleware,
      (req, res) => pagamentoCtrl.buscarPorCandidatura(req, res),
    );
    // Patch 22 — Bricks: resumo (totais Pix/cartão + economia) e public key do provedor ativo.
    app.get(
      "/api/pagamentos/candidatura/:candidaturaId/resumo",
      authMiddleware,
      (req, res) => pagamentoCtrl.resumo(req, res),
    );
    app.get(
      "/api/pagamentos/chave-publica",
      authMiddleware,
      (req, res) => pagamentoCtrl.chavePublica(req, res),
    );
    app.post(
      "/api/pagamentos/:id/reembolsar",
      authMiddleware,
      (req, res) => pagamentoCtrl.reembolsar(req, res),
    );
    app.post("/api/interno/pagamentos/processar", (req, res) =>
      pagamentoCtrl.processarJobs(req, res),
    );
    // Provedores (admin): segredos criptografados na entrada, mascarados na saída.
    app.get(
      "/api/admin/provedores-pagamento",
      authMiddleware,
      (req, res) => provedorPagamentoCtrl.listar(req, res),
    );
    app.put(
      "/api/admin/provedores-pagamento/:provedor",
      authMiddleware,
      (req, res) => provedorPagamentoCtrl.atualizar(req, res),
    );
    app.post(
      "/api/admin/provedores-pagamento/:provedor/ativar",
      authMiddleware,
      (req, res) => provedorPagamentoCtrl.ativar(req, res),
    );
    // Slides da landing (ADMIN): criar/editar/excluir. O controller exige
    // ADMIN ou SUPER_ADMIN (checkRole). Segue o mesmo padrao das rotas de
    // provedores acima: authMiddleware por rota.
    app.get(
      "/api/admin/slides",
      authMiddleware,
      (req, res) => slideCtrl.listarAdmin(req, res),
    );
    app.post(
      "/api/admin/slides",
      authMiddleware,
      (req, res) => slideCtrl.criar(req, res),
    );
    app.put(
      "/api/admin/slides/:id",
      authMiddleware,
      (req, res) => slideCtrl.atualizar(req, res),
    );
    app.delete(
      "/api/admin/slides/:id",
      authMiddleware,
      (req, res) => slideCtrl.deletar(req, res),
    );
    // Acoes dos botoes dos slides: controller existia sem rota.
    // Admin lista/edita; a publica (landing site/app) fica junto de /api/slides.
    app.get(
      "/api/admin/slides/acoes",
      authMiddleware,
      (req, res) => acaoBotaoCtrl.listarAdmin(req, res),
    );
    app.put(
      "/api/admin/slides/acoes/:id",
      authMiddleware,
      (req, res) => acaoBotaoCtrl.atualizar(req, res),
    );
    // Pix de terceiro: confirmação por e-mail (token 6 dígitos).
    app.post(
      "/api/usuario/pix/validar",
      authMiddleware,
      (req, res) => pixValidacaoCtrl.confirmar(req, res),
    );

    // Trampo-turnos (rotas que faltavam: o controller existia sem registro no App).
    app.get(
      "/api/trampo-turnos/trampo/:trampoId",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.listarPorTrampo(req, res),
    );
    app.post(
      "/api/trampo-turnos/trampo/:trampoId/gerar",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.gerar(req, res),
    );
    app.get(
      "/api/trampo-turnos/trampo/:trampoId/resumo",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.resumo(req, res),
    );
    app.put(
      "/api/trampo-turnos/:id/checkin",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.checkin(req, res),
    );
    app.put(
      "/api/trampo-turnos/:id/checkout",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.checkout(req, res),
    );
    app.put(
      "/api/trampo-turnos/:id/falta",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.falta(req, res),
    );
    app.put(
      "/api/trampo-turnos/:id/confirmar",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.confirmar(req, res),
    );
    app.put(
      "/api/trampos/:trampoId/turnos/cancelar-restantes",
      authMiddleware,
      (req, res) => trampoTurnoCtrl.cancelarRestantes(req, res),
    );

    // Repasses (worker, X-Worker-Secret).
    app.post("/api/interno/repasses/processar", (req, res) =>
      repasseCtrl.processarJobs(req, res),
    );

    if (paisCtrl)
      app.get("/api/paises", (req, res) =>
        paisCtrl.listar(req, res),
      );
    if (funcaoCtrl)
      app.get("/api/funcoes", (req, res) =>
        funcaoCtrl.listar(req, res),
      );
    if (tipoEnderecoCtrl)
      app.get("/api/tipos-endereco", (req, res) =>
        tipoEnderecoCtrl.listar(req, res),
      );
    app.get("/api/estados", (req, res) =>
      estadoCtrl.listar(req, res),
    );
    app.get("/api/estados/ativos", (req, res) =>
      estadoCtrl.listarAtivos(req, res),
    );
    app.get("/api/estados/:sigla", (req, res) =>
      estadoCtrl.buscarPorSigla(req, res),
    );
    app.get("/api/cidades/estado/:estadoId", (req, res) =>
      cidadeCtrl.listarPorEstado(req, res),
    );
    app.get("/api/cidades/por-estado/:sigla", (req, res) =>
      cidadeCtrl.listarPorEstadoSigla(req, res),
    );
    // Cidades de selecao sao PUBLICAS (front chama com apiGetPublic, sem token).
    // ANTES ficavam DEPOIS do use('/api', authMiddleware) -> todo GET /cidades caia em 401
    // (CadastroEndereco, CidadeService, PainelConfiguracaoCidades). :id/POST/PUT/DELETE ficam protegidos abaixo.
    app.get("/api/cidades", (req, res) =>
      cidadeCtrl.listar(req, res),
    );
    app.get("/api/cidades/todas", (req, res) =>
      cidadeCtrl.listarTodas(req, res),
    );
    app.get("/api/cidades/ativas", (req, res) =>
      cidadeCtrl.listarAtivas(req, res),
    );

    app.get(
      "/api/vagas/abertas",
      optionalAuthMiddleware,
      (req, res) => vagaCtrl.listar(req, res),
    );

    // Slides da landing (PUBLICO): a landing do site e a tela inicial do app
    // leem sem token, antes do login e do cadastro. ?origem=site | app
    app.get("/api/slides/acoes", (req, res) =>
      acaoBotaoCtrl.listarPublicas(req, res),
    );
    app.get("/api/slides", (req, res) =>
      slideCtrl.listarPublicos(req, res),
    );

    // GET /api/tipos-usuario é PÚBLICO (tem que ficar ANTES do authMiddleware).
    // ANTES: só existia na linha 233, DEPOIS do `use('/api', authMiddleware)`.
    // O front chama com apiGetPublic (SEM token) via useTiposUsuario() no Perfil / Cadastro.
    // Resultado: GET /tipos-usuario -> 401, hook caía no fallback hardcoded (FREELA/CONTRATANTE/DUAL).
    // AGORA: GET público antes do middleware. POST continua protegido (depois do middleware).
    // Express casa a PRIMEIRA rota que bate, então esse GET público ganha do GET protegido de baixo.
    if (tipoUsuarioCtrl)
      app.get("/api/tipos-usuario", (req, res) =>
        tipoUsuarioCtrl.listar(req, res),
      );

}
