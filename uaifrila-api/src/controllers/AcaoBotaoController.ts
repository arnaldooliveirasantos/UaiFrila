import { Response } from 'express';
import { AcaoBotaoService } from '../services/AcaoBotaoService';
import { BaseController, AuthRequest } from './BaseController';

export class AcaoBotaoController extends BaseController {
  private service: AcaoBotaoService;
  constructor() { super(); this.service = new AcaoBotaoService(); }

  // PUBLICO — landing (site e app), sem token. ?origem=site | app
  // Devolve cada acao com o destino JA resolvido para a origem.
  listarPublicas = async (req: AuthRequest, res: Response) => {
    try {
      const lista = await this.service.listarPublicas(String(req.query.origem || 'site'));
      return res.json({ success: true, data: lista });
    } catch (e: any) { return this.handleError(res, e); }
  };

  // ADMIN — exige ADMIN ou SUPER_ADMIN.
  listarAdmin = async (req: AuthRequest, res: Response) => {
    try {
      this.checkRole(req, ['ADMIN', 'SUPER_ADMIN']);
      const lista = await this.service.listarAdmin();
      return res.json({ success: true, data: this.mapListToPublic(lista, req) });
    } catch (e: any) { return this.handleError(res, e); }
  };
  atualizar = async (req: AuthRequest, res: Response) => {
    try {
      this.checkRole(req, ['ADMIN', 'SUPER_ADMIN']);
      const a = await this.service.atualizar(Number(req.params.id), req.body);
      if (!a) return this.error(res, 'Ação do botão não encontrada', 404);
      return res.json({ success: true, data: this.mapToPublic(a, req) });
    } catch (e: any) { return this.handleError(res, e); }
  };
}
