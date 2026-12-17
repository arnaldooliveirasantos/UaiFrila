import { BaseRepository } from './BaseRepository';
import { TransacaoModel } from '../models/TransacaoModel';
export class TransacaoRepository extends BaseRepository<TransacaoModel> {
  constructor() { super('transacoes', TransacaoModel); }

  async buscarPorCodigo(codigo: string): Promise<TransacaoModel | null> {
    const result = await this.query(`SELECT * FROM transacoes WHERE codigo = $1 LIMIT 1`, [codigo]);
    const rows = result.rows || result;
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  async listarPorUsuario(usuarioId: number): Promise<TransacaoModel[]> {
    const result = await this.query(`SELECT * FROM transacoes WHERE freela_id = $1 OR contratante_id = $1 ORDER BY criado_em DESC`, [usuarioId]);
    return this.mapRows(result.rows || result);
  }

  async listarPorStatus(status: string): Promise<TransacaoModel[]> {
    const result = await this.query(`SELECT * FROM transacoes WHERE status = $1 ORDER BY criado_em DESC`, [status]);
    return this.mapRows(result.rows || result);
  }

  async buscarPorTrampo(trampoId: number): Promise<TransacaoModel | null> { const r = await this.query(`SELECT * FROM transacoes WHERE trampo_id = $1 LIMIT 1`, [trampoId]); const rows = r.rows || []; return rows[0] ? this.mapRow(rows[0]) : null; }
  async relatorioPorCidade(cidadeId: number): Promise<any> {
    const result = await this.query(`
      SELECT COUNT(*) as total, SUM(valor_base) as total_base, SUM(taxa_valor) as total_taxa
      FROM transacoes WHERE cidade_id = $1
    `, [cidadeId]);
    return (result.rows||result)[0];
  }
  async buscarIdPorPagamento(pagamentoId: number): Promise<any | null> {
    const r = await this.query(`SELECT id FROM transacoes WHERE pagamento_id = $1 LIMIT 1`, [pagamentoId]);
    return (r.rows || [])[0] || null;
  }
  async criarEspelhoEscrow(dados: any): Promise<void> {
    await this.query(`INSERT INTO transacoes (codigo, pagamento_id, vaga_id, freela_id, contratante_id, valor_base, valor_total_contratante, valor_liquido_freela, status, metodo_pagamento, observacoes, expira_em, data_pagamento, criado_em) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'EM_ESCROW',$9,$10,$11,NOW(),NOW())`,
      [dados.codigo, dados.pagamento_id, dados.vaga_id, dados.freela_id, dados.contratante_id, dados.valor_base, dados.valor_total_contratante, dados.valor_liquido_freela, dados.metodo_pagamento, dados.observacoes, dados.expira_em]);
  }
  async atualizarStatusPorPagamento(status: string, pagamentoId: number, marcarDataPagamento = false): Promise<void> {
    if (marcarDataPagamento) {
      await this.query(`UPDATE transacoes SET status = $1, data_pagamento = NOW() WHERE pagamento_id = $2`, [status, pagamentoId]);
      return;
    }
    await this.query(`UPDATE transacoes SET status = $1 WHERE pagamento_id = $2`, [status, pagamentoId]);
  }

}
