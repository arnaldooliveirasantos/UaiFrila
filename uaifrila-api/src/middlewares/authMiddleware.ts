import { Pool } from "pg";
import jwt from "jsonwebtoken";
import { registrarErro } from "../utils/registrarErro";

// Autenticacao da API (extraida do App.ts sem mudar comportamento).
// setAuthPool e chamado no bootstrap (App) com o pool da aplicacao.

const JWT_SECRET = process.env.JWT_SECRET || "uaifrila-secret-2024";
let globalPool: Pool | null = null;

export function setAuthPool(pool: Pool) {
  globalPool = pool;
}

export function authMiddleware(req: any, res: any, next: any) {
  // Rotas PUBLICAS de auth: liberadas mesmo se registradas DEPOIS do
  // use('/api', authMiddleware). Usa originalUrl (caminho completo,
  // nao cortado pelo mount) para nao depender da ordem das rotas.
  // Sem isso, o clique em "Enviar codigo" no app caia em 401
  // "Token não fornecido" quando a versao no ar tinha essas rotas
  // depois do middleware (mesmo bug que ja houve com /cidades e
  // /tipos-usuario). As rotas ja estao antes do middleware no App.ts
  // atual — isto e defesa em profundidade.
  const caminho = String(req.originalUrl || req.url || "").split("?")[0];
  if (
    caminho === "/api/health" ||
    caminho === "/api/auth/login" ||
    caminho === "/api/auth/register" ||
    caminho === "/api/auth/solicitar-codigo" ||
    caminho === "/api/auth/validar-codigo" ||
    caminho === "/api/auth/reenviar-codigo" ||
    caminho === "/api/auth/cancelar-cadastro"
  ) return next();
  const header = req.headers.authorization;
  if (!header)
    return res
      .status(401)
      .json({ success: false, message: "Token não fornecido" });
  const token = header.replace("Bearer ", "");
  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    if (globalPool) {
      globalPool
        .query(
          `SELECT u.id, u.email, u.tipo_usuario_id, tu.chave as tipo_chave, tu.nivel_permissao FROM usuarios u LEFT JOIN tipos_usuario tu ON tu.id = u.tipo_usuario_id WHERE u.id = $1 LIMIT 1`,
          [decoded.id],
        )
        .then((result: any) => {
          if (result.rows && result.rows[0]) {
            const row = result.rows[0];
            req.usuario = {
              id: row.id,
              email: row.email,
              tipoUsuarioId: row.tipo_usuario_id,
              tipoChave: row.tipo_chave,
              tipo_chave: row.tipo_chave,
              nivelPermissao: row.nivel_permissao,
              nivel_permissao: row.nivel_permissao,
              isAdmin:
                (row.nivel_permissao || 0) >= 80 ||
                ["ADMIN", "SUPER_ADMIN"].includes(
                  (row.tipo_chave || "").toUpperCase(),
                ),
            };
            next();
          } else {
            return res
              .status(401)
              .json({ success: false, message: "Usuario nao encontrado" });
          }
        })
        .catch((e: any) => {
          registrarErro('App.authMiddleware.validarUsuario', e);
          return res.status(401).json({ success: false, message: "Falha ao validar usuario" });
        });
      return;
    }
    return res.status(401).json({ success: false, message: "Token invalido" });
  } catch {
    return res.status(401).json({ success: false, message: "Token inválido" });
  }
}

export function optionalAuthMiddleware(req: any, _res: any, next: any) {
  const header = req.headers.authorization;
  if (header) {
    try {
      const token = header.replace("Bearer ", "");
      const decoded: any = jwt.verify(token, JWT_SECRET);
      req.usuario = decoded;
    } catch (e: any) { registrarErro('App.optionalAuthMiddleware.tokenInvalido', e); }
  }
  next();
}
