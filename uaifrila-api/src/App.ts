import "reflect-metadata";
import express from "express";
import cors from "cors";
import { Pool } from "pg";
import { BaseRepository } from "./repositories/BaseRepository";
import { setAuthPool } from "./middlewares/authMiddleware";
import { registrarRotas } from "./routes";

// Bootstrap da API: pool, middlewares globais e registro das rotas.
// Autenticacao fica em middlewares/authMiddleware.ts e as rotas em
// routes/ (antes/depois do auth global, na ordem original).
// Re-exportados por compatibilidade com quem importava daqui.
export { authMiddleware, optionalAuthMiddleware, setAuthPool } from "./middlewares/authMiddleware";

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
    registrarRotas(this.expressApp);
  }
  public getApp() {
    return this.expressApp;
  }
}

export default App;
export function getApp() {
  const inst = new App();
  return inst.getApp();
}
