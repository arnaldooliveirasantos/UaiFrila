// API do app — URL base vem de ../config/env (arquivo .ts comum).
// TOKEN: o api.ts guarda o token sozinho (memoria + AsyncStorage)
// e anexa em TODA chamada protegida, automaticamente.
// ANTES: cada tela tinha que passar o token na mao em apiFetch().
// Se alguma tela esquecia, a API devolvia "Token não fornecido"
// (o authMiddleware rejeita rota protegida sem Authorization).
// O login em si e publico — o erro aparecia na chamada LOGO DEPOIS
// dele (ex.: /api/auth/me, /api/vagas/minhas, notificacoes).
// AGORA: a tela de login chama setAuthToken(token) UMA vez, e o
// resto das telas nao precisa se preocupar com token.
import { API_URL } from '../config/env';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE_TOKEN = '@uaifrila:token';

let authToken: string | null = null;
let carregandoToken: Promise<string | null> | null = null;

// Carrega o token salvo (roda 1 vez, na primeira chamada que precisar).
export async function getToken(): Promise<string | null> {
  if (authToken) return authToken;
  if (!carregandoToken) {
    carregandoToken = AsyncStorage.getItem(CHAVE_TOKEN).then((t) => {
      authToken = t || null;
      return authToken;
    }).catch(() => null);
  }
  return carregandoToken;
}

// Chame UMA vez apos o login bem-sucedido, com o token da resposta.
// Ex.: await setAuthToken(resposta.data?.token ?? resposta.token)
export async function setAuthToken(token: string | null): Promise<void> {
  authToken = token || null;
  carregandoToken = Promise.resolve(authToken);
  if (authToken) await AsyncStorage.setItem(CHAVE_TOKEN, authToken);
  else await AsyncStorage.removeItem(CHAVE_TOKEN);
}

// Chame no logout.
export async function clearAuthToken(): Promise<void> {
  await setAuthToken(null);
}

// Aliases com os nomes que o AuthContext importa.
// ANTES o AuthContext importava getToken/setToken/clearAuth, mas este
// api.ts so exportava setAuthToken/clearAuthToken (getToken era privado)
// — os 3 chegavam undefined e o login quebrava com
// "setToken is not a function" logo depois do codigo validar.
export const setToken = setAuthToken;
export const clearAuth = clearAuthToken;

// Opcional: chame 1 vez no inicio do App (antes da navegacao) para
// ja deixar o token em memoria. Nao e obrigatorio — o getToken()
// carrega sozinho na primeira chamada protegida.
export async function initAuth(): Promise<string | null> {
  return getToken();
}

export function getBaseUrl(): string {
  const url = String(API_URL ?? '').trim().replace(/\/$/, '');
  if (!url) {
    throw new Error(
      'API_URL vazia. Edite Uaifrila-smartPhones/src/config/env.ts e coloque ' +
      'a URL da API — no celular fisico, o IP do PC na rede (ex.: http://192.168.24.12:3000) ' +
      'ou a homologacao https://hom-api.uaifrila.com.br, NUNCA localhost ' +
      '(no celular, localhost e o proprio celular). Depois reinicie com ' +
      'npx react-native start --reset-cache e rode npm run android de novo.',
    );
  }
  if (__DEV__ && (url.includes('localhost') || url.includes('127.0.0.1')) && Platform.OS !== 'web') {
    console.warn(
      '[Api] API_URL com localhost no celular fisico NAO funciona (localhost = o proprio celular). ' +
      'Troque em src/config/env.ts e reinicie o Metro com --reset-cache. URL atual: ' + url,
    );
  }
  return url;
}

function join(path: string): string {
  const base = getBaseUrl();
  const p = path.startsWith('/') ? path : '/' + path;
  if (__DEV__) console.log('[Api] join', p, '->', base + p);
  return base + p;
}

async function tratarResposta(res: Response): Promise<any> {
  const texto = await res.text();
  let json: any = null;
  try { json = texto ? JSON.parse(texto) : null; } catch { /* corpo nao-JSON */ }
  if (!res.ok) {
    const msg = json?.message || json?.erro || json?.error || ('HTTP ' + res.status);
    const erro: any = new Error(String(msg));
    erro.status = res.status; // igual ao frontend: tela decide pelo status (401 desloga)
    throw erro;
  }
  return json;
}

// PUBLICO — sem token (landing, slides, tipos de usuario, login/codigo).
// ACEITA o 2o argumento (init): as telas de auth chamam
// apiGetPublic('/api/auth/solicitar-codigo', { method: 'POST', body: ... }).
// ANTES a assinatura era so (path) e o init era IGNORADO — tudo saia
// como GET e a API (so tem POST nessas rotas) devolvia 404/401.
// Agora repassa method/body/headers para o fetch.
export async function apiGetPublic(path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(join(path), {
    ...init,
    headers: { 'Content-Type': 'application/json', ...((init.headers as any) || {}) },
  });
  return tratarResposta(res);
}

// PROTEGIDO — anexa o token automaticamente (o da tela de login ou
// o salvo no AsyncStorage). So passe `token` aqui se a chamada usar
// um token diferente do da sessao — no uso normal, nao passe nada.
export async function apiFetch(path: string, init: RequestInit & { token?: string } = {}): Promise<any> {
  const { token, ...rest } = init as any;
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...((rest.headers as any) || {}) };
  const t = token ?? (await getToken());
  if (t) headers.Authorization = 'Bearer ' + t;
  else if (__DEV__) console.warn(
    '[Api] SEM TOKEN -> ' + path + ' — nenhuma tela chamou setAuthToken() ainda, ' +
    'ou o token salvo veio undefined. A API vai responder "Token não fornecido".',
  );
  const res = await fetch(join(path), { ...rest, headers });
  return tratarResposta(res);
}

export async function apiPost(path: string, body: any, token?: string): Promise<any> {
  return apiFetch(path, { method: 'POST', body: JSON.stringify(body ?? {}), token });
}

export async function apiPut(path: string, body: any): Promise<any> {
  return apiFetch(path, { method: 'PUT', body: JSON.stringify(body ?? {}) });
}

export async function apiDelete(path: string): Promise<any> {
  return apiFetch(path, { method: 'DELETE' });
}

// Resposta de lista da API: { success, data: [...] }. Fora desse
// formato e erro visivel, nao lista vazia inventada (sem fallback).
export function listaDaApi(d: any, contexto: string): any[] {
  const lista = d?.data;
  if (!Array.isArray(lista)) throw new Error(contexto + ': resposta da API fora do formato esperado');
  return lista;
}

export function formatarReais(v: any): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return 'R$ ' + n.toFixed(2).replace('.', ',');
}

// Mascara de moeda por centavos (igual maquininha): o que a pessoa
// digita entra pela direita. 1 -> 0,01 | 10 -> 0,10 | 1112 -> 11,12.
// Apagar tudo volta para vazio (campo sem valor).
export function mascaraMoeda(texto: string): string {
  const digitos = String(texto).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!digitos) return '';
  const centavos = digitos.padStart(3, '0');
  const reais = centavos.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${reais},${centavos.slice(-2)}`;
}
