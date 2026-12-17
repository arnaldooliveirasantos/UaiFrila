import express from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { registrarRotasAntesDoAuthGlobal } from "./rotasAntesDoAuthGlobal";
import { registrarRotasProtegidas } from "./rotasProtegidas";
import { AuthController } from "../controllers/AuthController";
import { SolicitarCodigoController } from "../controllers/SolicitarCodigoController";
import { ValidarCodigoController } from "../controllers/ValidarCodigoController";
import { UsuarioController } from "../controllers/UsuarioController";
import { VagaController } from "../controllers/VagaController";
import { VagaTurnoController } from "../controllers/VagaTurnoController";
import { CidadeController } from "../controllers/CidadeController";
import { EstadoController } from "../controllers/EstadoController";
import { EnderecoController } from "../controllers/EnderecoController";
import { CandidaturaController } from "../controllers/CandidaturaController";
import { TrampoController } from "../controllers/TrampoController";
import { TransacaoController } from "../controllers/TransacaoController";
import { AvaliacaoController } from "../controllers/AvaliacaoController";
import { VariavelSistemaController } from "../controllers/VariavelSistemaController";
import { ExpansaoCidadeController } from "../controllers/ExpansaoCidadeController";
import { PermissaoController } from "../controllers/PermissaoController";
import { GanhosController } from "../controllers/GanhosController";
import { CategoriaFuncaoController } from "../controllers/CategoriaFuncaoController";
import { UsuarioFuncaoController } from "../controllers/UsuarioFuncaoController";
import { UsuarioPixController } from "../controllers/UsuarioPixController";
import { PaisController } from "../controllers/PaisController";
import { TipoUsuarioController } from "../controllers/TipoUsuarioController";
import { StatusUsuarioController } from "../controllers/StatusUsuarioController";
import { FuncaoController } from "../controllers/FuncaoController";
import { TipoEnderecoController } from "../controllers/TipoEnderecoController";
import { ConversaController } from "../controllers/ConversaController";
import { MensagemController } from "../controllers/MensagemController";
import { NotificacaoController } from "../controllers/NotificacaoController";
import { VagaTemplateController } from "../controllers/VagaTemplateController";
import { PagamentoController } from "../controllers/PagamentoController";
import { ProvedorPagamentoController } from "../controllers/ProvedorPagamentoController";
import { SlideController } from "../controllers/SlideController"; // Slides da landing (Modelo B web / Modelo C app).
import { PixValidacaoController } from "../controllers/PixValidacaoController";
import { RepasseController } from "../controllers/RepasseController";
import { TrampoTurnoController } from "../controllers/TrampoTurnoController";
import { AcaoBotaoController } from "../controllers/AcaoBotaoController";
import { CancelarCadastroController } from "../controllers/CancelarCadastroController";

import { EnderecoVagaController } from "../controllers/EnderecoVagaController";

// Registro de todas as rotas da API, preservando a ordem original do
// App.ts: primeiro as rotas antes do auth global, depois o
// use('/api', authMiddleware) e por fim as rotas protegidas.
export function registrarRotas(app: express.Application) {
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
    const pixValidacaoCtrl: any = new PixValidacaoController();
    const repasseCtrl: any = new RepasseController();
    const trampoTurnoCtrl: any = new TrampoTurnoController();
    const acaoBotaoCtrl: any = new AcaoBotaoController();
    const cancelarCadastroCtrl: any = new CancelarCadastroController();
  const controllers = { authCtrl, solicitarCtrl, validarCtrl, usuarioCtrl, vagaCtrl, vagaTurnoCtrl, cidadeCtrl, estadoCtrl, enderecoCtrl, enderecoVagaCtrl, candidaturaCtrl, trampoCtrl, transacaoCtrl, avaliacaoCtrl, paisCtrl, tipoUsuarioCtrl, statusUsuarioCtrl, funcaoCtrl, tipoEnderecoCtrl, variavelCtrl, expansaoCtrl, permissaoCtrl, ganhosCtrl, categoriaFuncaoCtrl, usuarioFuncaoCtrl, usuarioPixCtrl, conversaCtrl, mensagemCtrl, notificacaoCtrl, vagaTemplateCtrl, pagamentoCtrl, provedorPagamentoCtrl, slideCtrl, pixValidacaoCtrl, repasseCtrl, trampoTurnoCtrl, acaoBotaoCtrl, cancelarCadastroCtrl };
  registrarRotasAntesDoAuthGlobal(app, controllers);
  app.use("/api", authMiddleware);
  registrarRotasProtegidas(app, controllers);
}
