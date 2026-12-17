import { Response } from 'express';
import { SlideService } from '../services/SlideService';
import { BaseController, AuthRequest } from './BaseController';

export class SlideController extends BaseController {
  private service: SlideService;
  constructor() { super(); this.service = new SlideService(); }

  // PUBLICO — landing (site e app), sem token. ?origem=site | app
  listarPublicos = async (req: AuthRequest, res: Response) => {
    try {
      const lista = await this.service.listarPublicos(String(req.query.origem || 'site'));
      return res.json({ success: true, data: this.mapListToPublic(lista, req) });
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
  criar = async (req: AuthRequest, res: Response) => {
    try {
      this.checkRole(req, ['ADMIN', 'SUPER_ADMIN']);
      const s = await this.service.criar(req.body);
      return res.status(201).json({ success: true, data: this.mapToPublic(s, req) });
    } catch (e: any) { return this.handleError(res, e); }
  };
  atualizar = async (req: AuthRequest, res: Response) => {
    try {
      this.checkRole(req, ['ADMIN', 'SUPER_ADMIN']);
      const s = await this.service.atualizar(Number(req.params.id), req.body);
      if (!s) return this.error(res, 'Slide não encontrado', 404);
      return res.json({ success: true, data: this.mapToPublic(s, req) });
    } catch (e: any) { return this.handleError(res, e); }
  };
  deletar = async (req: AuthRequest, res: Response) => {
    try {
      this.checkRole(req, ['ADMIN', 'SUPER_ADMIN']);
      await this.service.deletar(Number(req.params.id));
      return res.json({ success: true, message: 'Slide excluído' });
    } catch (e: any) { return this.handleError(res, e); }
  };
}
