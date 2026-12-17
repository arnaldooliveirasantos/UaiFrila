import { BaseRepository } from "./BaseRepository";
import { TrampoTurnoModel } from "../models/TrampoTurnoModel";
export class TrampoTurnoRepository extends BaseRepository<TrampoTurnoModel> {
  constructor() { super("trampo_turnos", TrampoTurnoModel); }
  async listarPorTrampo(trampoId: number): Promise<TrampoTurnoModel[]> {
    const r = await this.query(`SELECT tt.*, vt.data, vt.hora_inicio, vt.hora_fim, vt.atravessa_meia_noite, vt.duracao_minutos FROM trampo_turnos tt JOIN vaga_turnos vt ON vt.id = tt.vaga_turno_id WHERE tt.trampo_id = $1 ORDER BY vt.data, vt.hora_inicio`, [trampoId]);
    return this.mapRows(r.rows || []);
  }
  async buscarPorTrampoETurno(trampoId: number, vagaTurnoId: number): Promise<TrampoTurnoModel | null> {
    const r = await this.query(`SELECT * FROM trampo_turnos WHERE trampo_id = $1 AND vaga_turno_id = $2 LIMIT 1`, [trampoId, vagaTurnoId]);
    return (r.rows || [])[0] ? this.mapRow(r.rows[0]) : null;
  }
  async listarRawPorTrampo(trampoId: number): Promise<any[]> {
    const r = await this.query(`SELECT tt.*, vt.data, vt.hora_inicio, vt.hora_fim, vt.atravessa_meia_noite, vt.duracao_minutos FROM trampo_turnos tt JOIN vaga_turnos vt ON vt.id = tt.vaga_turno_id WHERE tt.trampo_id = $1 ORDER BY vt.data, vt.hora_inicio`, [trampoId]);
    return r.rows || [];
  }
  async cancelarRestantes(trampoId: number): Promise<void> {
    await this.query(`UPDATE trampo_turnos SET status = 'CANCELADO', atualizado_em = NOW() WHERE trampo_id = $1 AND status IN ('AGENDADO','EM_ANDAMENTO')`, [trampoId]);
  }
  async buscarComParticipantes(trampoTurnoId: number): Promise<any | null> {
    const r = await this.query(`SELECT tt.*, t.freela_id, t.contratante_id FROM trampo_turnos tt JOIN trampos t ON t.id = tt.trampo_id WHERE tt.id = $1`, [trampoTurnoId]);
    return (r.rows || [])[0] || null;
  }
  async listarIdsConfirmadosSemRepasse(): Promise<any[]> {
    const r = await this.query(`SELECT tt.id FROM trampo_turnos tt WHERE tt.status = 'CONFIRMADO' AND NOT EXISTS (SELECT 1 FROM repasses rp WHERE rp.trampo_turno_id = tt.id) LIMIT 100`);
    return r.rows || [];
  }
  async listarValoresPorVagaEFreela(vagaId: number, freelaId: number): Promise<any[]> {
    const r = await this.query(`SELECT tt.valor_servico, tt.valor_transporte, tt.status FROM trampo_turnos tt JOIN trampos t ON t.id = tt.trampo_id WHERE t.vaga_id = $1 AND t.freela_id = $2`, [vagaId, freelaId]);
    return r.rows || [];
  }

}
