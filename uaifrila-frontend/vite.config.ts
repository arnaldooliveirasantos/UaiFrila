import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// Le o .env EXPLICITAMENTE e falha o build se VITE_API_URL nao existir.
// O .env tem que estar na raiz do frontend (ao lado deste arquivo) ANTES do build.
// No Railway/Vercel, o .env NAO vai no deploy: cadastre VITE_API_URL nas
// Variables do servico e faca redeploy (rebuild).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  if (!env.VITE_API_URL) {
    throw new Error('[Vite] VITE_API_URL nao encontrado. Crie .env na raiz do frontend com VITE_API_URL=https://hom-api.uaifrila.com.br (local: reinicie o dev server; deploy: cadastre a variavel no painel e faca rebuild).');
  }
  return { plugins: [react()], server: { host: '0.0.0.0', port: 5173 } };
});
