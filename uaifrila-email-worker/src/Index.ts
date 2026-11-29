// email-worker/src/Index.ts - SO E-MAIL, nada de pagamento/repasse/escrow aqui
import { Pool } from "pg";
import { WorkerLogger } from "./Logger";
import { processarEmails } from "./EmailJob";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
});
const log = new WorkerLogger(pool);
const INTERVAL_MS = Number(process.env.WORKER_INTERVAL_MS || 10000);
let emExecucao = false;

async function tick() {
  if (emExecucao) {
    await log.warn("tick ignorado: anterior ainda em execucao");
    return;
  }
  emExecucao = true;
  try {
    await log.info("tick inicio - email-worker", { intervalMs: INTERVAL_MS });
    await processarEmails(pool, log);
    await log.info("tick fim ok - email-worker");
  } catch (e: any) {
    await log.error("tick falhou - email-worker", {
      erro: String(e?.message || e),
    });
  } finally {
    emExecucao = false;
  }
}
async function iniciar() {
  await log.info("email-worker V5 - SO E-MAIL - email_historico_disparos", {
    intervalMs: INTERVAL_MS,
    temResendKey: Boolean(process.env.RESEND_API_KEY),
    temDatabaseUrl: Boolean(process.env.DATABASE_URL),
    frontendUrl: process.env.FRONTEND_URL,
  });
  setInterval(() => {
    void tick();
  }, INTERVAL_MS);
  await tick();
}
process.on("SIGTERM", async () => {
  await pool.end();
  process.exit(0);
});
process.on("SIGINT", async () => {
  await pool.end();
  process.exit(0);
});
void iniciar();
