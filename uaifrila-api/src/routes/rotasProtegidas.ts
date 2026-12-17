import express from "express";

// Rotas registradas DEPOIS do use('/api', authMiddleware), na mesma ordem
// em que estavam no App.ts. Todas exigem token (exceto /health, fora de
// /api, e /api/health, liberada na whitelist do authMiddleware).
export function registrarRotasProtegidas(app: express.Application, c: any) {
  const { authCtrl, solicitarCtrl, validarCtrl, usuarioCtrl, vagaCtrl, vagaTurnoCtrl, cidadeCtrl, estadoCtrl, enderecoCtrl, enderecoVagaCtrl, candidaturaCtrl, trampoCtrl, transacaoCtrl, avaliacaoCtrl, paisCtrl, tipoUsuarioCtrl, statusUsuarioCtrl, funcaoCtrl, tipoEnderecoCtrl, variavelCtrl, expansaoCtrl, permissaoCtrl, ganhosCtrl, categoriaFuncaoCtrl, usuarioFuncaoCtrl, usuarioPixCtrl, conversaCtrl, mensagemCtrl, notificacaoCtrl, vagaTemplateCtrl, pagamentoCtrl, provedorPagamentoCtrl, slideCtrl, pixValidacaoCtrl, repasseCtrl, trampoTurnoCtrl } = c;
    app.get("/api/auth/me", (req, res) => authCtrl.me(req, res));
    app.get("/api/usuarios", (req, res) =>
      usuarioCtrl.listar(req, res),
    );
    app.get("/api/usuarios/freelas", (req, res) =>
      usuarioCtrl.listarFreelas(req, res),
    );
    app.get("/api/usuarios/:id/completo", (req, res) =>
      usuarioCtrl.buscarPorIdCompleto(req, res),
    );
    app.get("/api/usuarios/:id", (req, res) =>
      usuarioCtrl.buscarPorId(req, res),
    );
    app.put("/api/usuarios/:id", (req, res) =>
      usuarioCtrl.atualizar(req, res),
    );
    app.delete("/api/usuarios/:id", (req, res) =>
      usuarioCtrl.deletar(req, res),
    );

    app.get("/api/cidades/:id", (req, res) =>
      cidadeCtrl.buscarPorId(req, res),
    );
    app.post("/api/cidades", (req, res) =>
      cidadeCtrl.criar(req, res),
    );
    app.put("/api/cidades/:id", (req, res) =>
      cidadeCtrl.atualizar(req, res),
    );
    app.delete("/api/cidades/:id", (req, res) =>
      cidadeCtrl.deletar(req, res),
    );

    app.get("/api/estados/todos", (req, res) =>
      estadoCtrl.listarTodos(req, res),
    );
    app.get("/api/estados/id/:id", (req, res) =>
      estadoCtrl.buscarPorId(req, res),
    );
    app.post("/api/estados", (req, res) =>
      estadoCtrl.criar(req, res),
    );
    app.put("/api/estados/:id", (req, res) =>
      estadoCtrl.atualizar(req, res),
    );
    app.delete("/api/estados/:id", (req, res) =>
      estadoCtrl.deletar(req, res),
    );

    app.get("/api/enderecos/meus", (req, res) =>
      enderecoCtrl.meusEnderecos(req, res),
    );
    app.get("/api/enderecos/ativo", (req: any, res: any) => {
      if (enderecoCtrl.buscarAtivo) return enderecoCtrl.buscarAtivo(req, res);
      return enderecoCtrl.meusEnderecos(req, res);
    });
    app.get("/api/enderecos/usuario/:usuarioId", (req, res) =>
      enderecoCtrl.listarPorUsuario(req, res),
    );
    app.get("/api/enderecos/todos", (req, res) =>
      enderecoCtrl.listarTodos(req, res),
    );
    app.get("/api/enderecos/:id", (req, res) =>
      enderecoCtrl.buscarPorId(req, res),
    );
    app.post("/api/enderecos", (req, res) =>
      enderecoCtrl.criar(req, res),
    );
    app.put("/api/enderecos/:id", (req, res) =>
      enderecoCtrl.atualizar(req, res),
    );
    app.put("/api/enderecos/:id/ativo", (req, res) =>
      enderecoCtrl.definirAtivo(req, res),
    );
    app.delete("/api/enderecos/:id", (req, res) =>
      enderecoCtrl.deletar(req, res),
    );

    app.post("/api/enderecos-vaga", (req, res) =>
      enderecoVagaCtrl.vincular(req, res),
    );
    app.post("/api/enderecos/vincular-vaga", (req, res) =>
      enderecoVagaCtrl.vincular(req, res),
    );
    app.get("/api/enderecos-vaga/vaga/:vagaId", (req, res) =>
      enderecoVagaCtrl.listarPorVaga(req, res),
    );
    app.get("/api/enderecos/vaga/:vagaId", (req, res) =>
      enderecoVagaCtrl.listarPorVaga(req, res),
    );
    app.get(
      "/api/enderecos-vaga/endereco/:enderecoId",
      (req, res) => enderecoVagaCtrl.listarPorEndereco(req, res),
    );
    app.get("/api/enderecos-vaga", (req, res) =>
      enderecoVagaCtrl.listar(req, res),
    );
    app.delete("/api/enderecos-vaga", (req, res) =>
      enderecoVagaCtrl.desvincular(req, res),
    );

    // VAGAS - ORDEM FIXA
    // (a rota pública /api/vagas/abertas já está acima, antes do authMiddleware —
    //  a duplicata que estava aqui nunca executava, pois o Express casa a primeira.)
    app.get("/api/vagas/minhas", (req, res) =>
      vagaCtrl.minhasVagas(req, res),
    );
    // Removido: /api/vagas/minhas-publicadas (regra do projeto — só /api/vagas/minhas).
    app.get("/api/vagas/todas", (req, res) =>
      vagaCtrl.listarTodas(req, res),
    );
    app.get("/api/vagas/contratante/:contratanteId", (req, res) =>
      vagaCtrl.listarPorContratante(req, res),
    );
    app.post("/api/vagas/calcular", (req, res) =>
      vagaCtrl.calcular
        ? vagaCtrl.calcular(req, res)
        : res.json({ success: true, calculo: {} }),
    );
    app.post("/api/vagas/criar", (req, res) =>
      vagaCtrl.criar(req, res),
    );
    app.post("/api/vagas", (req, res) => vagaCtrl.criar(req, res));
    // Turnos da vaga (agenda: dias + periodos + valor por turno)
    app.get("/api/vagas/:vagaId/turnos", (req, res) =>
      vagaTurnoCtrl.listarPorVaga(req, res),
    );
    app.get("/api/vagas/:vagaId/turnos/resumo", (req, res) =>
      vagaTurnoCtrl.resumo(req, res),
    );
    app.put("/api/vagas/:vagaId/turnos", (req, res) =>
      vagaTurnoCtrl.substituirAgenda(req, res),
    );
    app.post("/api/vagas/:vagaId/turnos", (req, res) =>
      vagaTurnoCtrl.criar(req, res),
    );
    app.put("/api/vagas/turnos/:id", (req, res) =>
      vagaTurnoCtrl.atualizar(req, res),
    );
    app.delete("/api/vagas/turnos/:id", (req, res) =>
      vagaTurnoCtrl.deletar(req, res),
    );
    app.get("/api/vagas/:id", (req, res) =>
      vagaCtrl.buscarPorId(req, res),
    );
    app.put("/api/vagas/:id", (req, res) =>
      vagaCtrl.atualizar(req, res),
    );
    app.delete("/api/vagas/:id", (req, res) =>
      vagaCtrl.deletar(req, res),
    );
    app.put("/api/vagas/:id/fechar", (req, res) =>
      vagaCtrl.fecharVaga(req, res),
    );
    app.put("/api/vagas/:id/cancelar", (req, res) =>
      vagaCtrl.cancelarVaga(req, res),
    );

    app.get("/api/candidaturas/minhas", (req, res) =>
      candidaturaCtrl.minhasCandidaturas(req, res),
    );
    app.get("/api/candidaturas/vaga/:vagaId", (req, res) =>
      candidaturaCtrl.listarPorVaga(req, res),
    );
    app.get("/api/candidaturas/todas", (req, res) =>
      candidaturaCtrl.listarTodas(req, res),
    );
    app.post("/api/candidaturas", (req, res) =>
      candidaturaCtrl.candidatar(req, res),
    );
    // Fases 1: seleção em lote, confirmar/recusar seleção, visto, resumo, prazos.
    // (Ordem importa: rotas literais antes de /api/candidaturas/:id/...)
    app.post("/api/candidaturas/processar-prazos", (req, res) =>
      candidaturaCtrl.processarPrazos(req, res),
    );
    app.post(
      "/api/candidaturas/vaga/:vagaId/selecionar",
      (req, res) => candidaturaCtrl.selecionarEmLote(req, res),
    );
    app.get("/api/candidaturas/vaga/:vagaId/selecao", (req, res) =>
      candidaturaCtrl.resumoSelecao(req, res),
    );
    app.post(
      "/api/candidaturas/:id/confirmar-selecao",
      (req, res) => candidaturaCtrl.confirmarSelecao(req, res),
    );
    app.post("/api/candidaturas/:id/recusar-selecao", (req, res) =>
      candidaturaCtrl.recusarSelecao(req, res),
    );
    app.post("/api/candidaturas/:id/recusar", (req, res) =>
      candidaturaCtrl.recusar(req, res),
    );
    app.post("/api/candidaturas/:id/cancelar", (req, res) =>
      candidaturaCtrl.cancelar(req, res),
    );
    app.post("/api/candidaturas/:id/visto", (req, res) =>
      candidaturaCtrl.marcarVisto(req, res),
    );
    app.put("/api/candidaturas/:id/status", (req, res) =>
      candidaturaCtrl.atualizarStatus(req, res),
    );
    app.delete("/api/candidaturas/:id", (req, res) =>
      candidaturaCtrl.deletar(req, res),
    );

    app.get("/api/trampos/meus", (req, res) =>
      trampoCtrl.meusTrampos(req, res),
    );
    app.get("/api/trampos/todos", (req, res) =>
      trampoCtrl.listarTodos(req, res),
    );
    // Meus Trampos (frontend): trampo + turnos + acerto da candidatura.
    // Controller/Service ja existiam; faltava registrar a rota.
    app.get(
      "/api/trampos/por-candidatura/:candidaturaId",
      (req, res) => trampoCtrl.buscarPorCandidatura(req, res),
    );
    app.get("/api/trampos/:id", (req, res) =>
      trampoCtrl.buscarPorId(req, res),
    );
    app.post("/api/trampos", (req, res) =>
      trampoCtrl.criar(req, res),
    );
    app.put("/api/trampos/:id", (req, res) =>
      trampoCtrl.atualizar(req, res),
    );
    app.post("/api/trampos/:id/iniciar", (req, res) =>
      trampoCtrl.iniciar(req, res),
    );
    app.post("/api/trampos/:id/confirmar-presenca", (req, res) =>
      trampoCtrl.confirmarPresenca(req, res),
    );
    app.post("/api/trampos/:id/finalizar", (req, res) =>
      trampoCtrl.finalizar(req, res),
    );

    app.get("/api/transacoes/minhas", (req, res) =>
      transacaoCtrl.minhasTransacoes(req, res),
    );
    app.get("/api/transacoes/todas", (req, res) =>
      transacaoCtrl.listarTodas(req, res),
    );
    app.get("/api/transacoes/:id", (req, res) =>
      transacaoCtrl.buscarPorId(req, res),
    );
    app.post("/api/transacoes", (req, res) =>
      transacaoCtrl.criar(req, res),
    );
    app.put("/api/transacoes/:id/status", (req, res) =>
      transacaoCtrl.atualizarStatus(req, res),
    );

    app.get("/api/avaliacoes", (req, res) =>
      avaliacaoCtrl.listar(req, res),
    );
    app.get("/api/avaliacoes/avaliado/:avaliadoId", (req, res) =>
      avaliacaoCtrl.listarPorAvaliado(req, res),
    );
    app.get("/api/avaliacoes/minhas", (req, res) =>
      avaliacaoCtrl.minhasAvaliacoes(req, res),
    );
    app.get("/api/avaliacoes/pendentes", (req, res) =>
      avaliacaoCtrl.pendentes(req, res),
    );
    app.post("/api/avaliacoes", (req, res) =>
      avaliacaoCtrl.criar(req, res),
    );
    app.delete("/api/avaliacoes/:id", (req, res) =>
      avaliacaoCtrl.deletar(req, res),
    );

    if (tipoUsuarioCtrl) {
      app.post("/api/tipos-usuario", (req, res) =>
        tipoUsuarioCtrl.criar(req, res),
      );
    }
    if (statusUsuarioCtrl)
      app.get("/api/status-usuario", (req, res) =>
        statusUsuarioCtrl.listar(req, res),
      );
    if (tipoEnderecoCtrl)
      app.get("/api/tipos-endereco/todos", (req, res) =>
        tipoEnderecoCtrl.listarTodos(req, res),
      );

    app.get("/api/variaveis", (req, res) =>
      variavelCtrl.listar(req, res),
    );
    app.get("/api/variaveis/categoria/:categoria", (req, res) =>
      variavelCtrl.listarPorCategoria(req, res),
    );
    app.get("/api/variaveis/:chave", (req, res) =>
      variavelCtrl.buscarPorChave(req, res),
    );
    app.put("/api/variaveis/:chave", (req, res) =>
      variavelCtrl.atualizarPorChave(req, res),
    );

    app.post("/api/expansao/solicitar", (req, res) =>
      expansaoCtrl.solicitar(req, res),
    );
    app.get("/api/expansao", (req, res) =>
      expansaoCtrl.listar(req, res),
    );
    app.get("/api/expansao/status/:status", (req, res) =>
      expansaoCtrl.listarPorStatus(req, res),
    );
    app.get("/api/expansao/dashboard", (req, res) =>
      expansaoCtrl.dashboard(req, res),
    );
    app.put("/api/expansao/:id/status", (req, res) =>
      expansaoCtrl.atualizarStatus(req, res),
    );
    app.delete("/api/expansao/:id", (req, res) =>
      expansaoCtrl.deletar(req, res),
    );

    app.get("/api/ganhos/meus", (req, res) =>
      ganhosCtrl.meusGanhos(req, res),
    );
    // Dados PIX do usuário logado - CORRIGIDO: rotas não existiam, DadosPix.tsx chamava e tomava 404.
    // Padrão do arquivo: depois do use('/api', authMiddleware), sem authMiddleware por rota.
    app.get("/api/usuario/pix", (req, res) =>
      usuarioPixCtrl.buscarMeu(req, res),
    );
    app.get("/api/usuario/pix/historico", (req, res) =>
      usuarioPixCtrl.listarHistorico(req, res),
    );
    app.post("/api/usuario/pix", (req, res) =>
      usuarioPixCtrl.salvar(req, res),
    );
    app.delete("/api/usuario/pix", (req, res) =>
      usuarioPixCtrl.excluir(req, res),
    );

    // Funções / categorias / experiência do freela
    app.get("/api/categorias-funcao", (req, res) =>
      categoriaFuncaoCtrl.listar(req, res),
    );
    app.get("/api/categorias-funcao/com-funcoes", (req, res) =>
      categoriaFuncaoCtrl.listarComFuncoes(req, res),
    );
    app.get("/api/minhas-funcoes", (req, res) =>
      usuarioFuncaoCtrl.minhas(req, res),
    );
    app.post("/api/minhas-funcoes", (req, res) =>
      usuarioFuncaoCtrl.salvar(req, res),
    );
    app.delete("/api/minhas-funcoes/:funcaoId", (req, res) =>
      usuarioFuncaoCtrl.remover(req, res),
    );
    app.get("/api/permissoes", (req, res) =>
      permissaoCtrl.listar(req, res),
    );
    app.get("/api/permissoes/categorias", (req, res) =>
      permissaoCtrl.categorias(req, res),
    );
    app.get("/api/permissoes/matriz", (req, res) =>
      permissaoCtrl.matriz(req, res),
    );
    app.get("/api/permissoes/meu-tipo", (req, res) =>
      permissaoCtrl.meuTipo(req, res),
    );
    app.post("/api/permissoes", (req, res) =>
      permissaoCtrl.criar(req, res),
    );
    app.put("/api/permissoes/:id", (req, res) =>
      permissaoCtrl.atualizar(req, res),
    );

    app.get("/api/conversas/minhas", (req, res) =>
      conversaCtrl.listarMinhas(req, res),
    );
    // Fase 3: templates de vaga (publicar em 30 segundos).
    app.get("/api/vaga-templates", (req, res) =>
      vagaTemplateCtrl.listar(req, res),
    );
    // Notificacoes: existiam service/controller/tela, mas NENHUMA rota — a tela
    // sempre caia em erro e o sino do Navbar nunca tinha contador.
    app.get("/api/notificacoes/minhas", (req, res) =>
      notificacaoCtrl.listarMinhas(req, res),
    );
    app.get("/api/notificacoes/nao-lidas", (req, res) =>
      notificacaoCtrl.contarNaoLidas(req, res),
    );
    app.put("/api/notificacoes/lidas/todas", (req, res) =>
      notificacaoCtrl.marcarTodasComoLidas(req, res),
    );
    app.put("/api/notificacoes/:id/lida", (req, res) =>
      notificacaoCtrl.marcarComoLida(req, res),
    );
    app.post("/api/conversas", (req, res) =>
      conversaCtrl.buscarOuCriar(req, res),
    );
    app.get("/api/conversas/:conversaId/mensagens", (req, res) =>
      mensagemCtrl.listarPorConversa(req, res),
    );
    app.post("/api/conversas/:conversaId/mensagens", (req, res) =>
      mensagemCtrl.enviar(req, res),
    );
    app.post("/api/conversas/:conversaId/lida", (req, res) =>
      mensagemCtrl.marcarComoLida(req, res),
    );

    app.get("/health", (_req, res) => res.json({ status: "ok" }));
    app.get("/api/health", (_req, res) =>
      res.json({ status: "ok" }),
    );
}
