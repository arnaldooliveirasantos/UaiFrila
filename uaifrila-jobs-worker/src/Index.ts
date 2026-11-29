// jobs-worker/src/Index.ts - PAGAMENTO / REPASSE / ESCROW + GEOCODIFICACAO - SEM E-MAIL
import { Pool } from 'pg';
import { WorkerLogger } from './Logger';
import { processarPagamentos } from './PagamentoJob';
import { processarRepasses, autoConfirmarTurnos } from './RepasseJob';
import { liberarEscrowAutomatico } from './EscrowJob';
import { processarGeocodificacao } from './GeocodificacaoJob';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
const log = new WorkerLogger(pool);
const INTERVAL_MS = Number(process.env.WORKER_INTERVAL_MS || 30000);
let emExecucao = false;

async function tick() {
  if (emExecucao) { await log.warn('tick ignorado: anterior ainda em execucao'); return; }
  emExecucao = true;
  try {
    await log.info('tick inicio - jobs-worker', { intervalMs: INTERVAL_MS });
    try { await processarPagamentos(log); } catch (e: any) { await log.error('PagamentoJob falhou', { erro: String(e?.message || e) }); }
    try { await processarRepasses(log); } catch (e: any) { await log.error('RepasseJob falhou', { erro: String(e?.message || e) }); }
    try { await autoConfirmarTurnos(pool, log); } catch (e: any) { await log.error('autoConfirmarTurnos falhou', { erro: String(e?.message || e) }); }
    try { await liberarEscrowAutomatico(pool, log); } catch (e: any) { await log.error('EscrowJob falhou', { erro: String(e?.message || e) }); }
    try { await processarGeocodificacao(pool, log); } catch (e: any) { await log.error('GeocodificacaoJob falhou', { erro: String(e?.message || e) }); }
    await log.info('tick fim ok - jobs-worker');
  } catch (e: any) { await log.error('tick falhou - jobs-worker', { erro: String(e?.message || e) }); }
  finally { emExecucao = false; }
}
async function iniciar() {
  await log.info('jobs-worker V2.1 - PAGAMENTO/REPASSE/ESCROW + GEOCODIFICACAO (corrigido pelo Index antigo)', {
    intervalMs: INTERVAL_MS, apiUrl: (process.env.API_URL || '').replace(/\/$/, ''),
    temWorkerSecret: Boolean(process.env.WORKER_SECRET), temDatabaseUrl: Boolean(process.env.DATABASE_URL),
    geocodificacaoBatchSize: Number(process.env.GEOCODIFICACAO_BATCH_SIZE) || 10,
    geocodificacaoMaxTentativas: Number(process.env.GEOCODIFICACAO_MAX_TENTATIVAS) || 10,
    geocodificacaoRetryMinutos: Number(process.env.GEOCODIFICACAO_RETRY_MINUTOS) || 60,
  });
  setInterval(() => { void tick(); }, INTERVAL_MS);
  await tick();
}
process.on('SIGTERM', async () => { await pool.end(); process.exit(0); });
process.on('SIGINT', async () => { await pool.end(); process.exit(0); });
void iniciar();
