// AuthContext do app: sessao por codigo de e-mail (mesmas APIs do
// frontend) + acesso rapido por digital/PIN do aparelho depois do
// primeiro login.
//
// Fluxo:
// 1. Primeiro login: e-mail -> codigo -> entra. O app oferece ativar
//    a digital/PIN (oferecerBiometria).
// 2. Abertura seguinte com biometria ativa: tela de bloqueio pede a
//    confirmacao do aparelho e so entao o token sai do cofre.
// 3. Sem biometria: token salvo valida em /api/auth/me como antes;
//    401 limpa a sessao, erro de rede mantem e avisa.
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, clearAuth, getToken, setToken } from '../services/api';
import {
  ativarBiometria, biometriaAtiva, biometriaDisponivel, desativarBiometria,
  desbloquearComBiometria, emailBiometria,
} from '../services/BiometriaService';

export type Usuario = {
  id: number; email: string; nome?: string; nome_completo?: string;
  tipo_chave?: string; tipo_usuario_id?: number; nivel_permissao?: number;
  foto?: string; [chave: string]: any;
};

type CtxType = {
  usuario: Usuario | null;
  carregando: boolean;
  erroSessao: string;
  bloqueado: boolean; // biometria ativa aguardando confirmacao
  emailBloqueio: string | null;
  oferecerBiometria: boolean;
  login: (resposta: any) => Promise<void>;
  logout: () => Promise<void>;
  setUsuario: (u: Usuario | null) => void;
  desbloquear: () => Promise<void>;
  entrarComCodigo: () => Promise<void>; // sai do bloqueio e volta ao login por e-mail
  ativarAcessoRapido: () => Promise<void>;
  recusarAcessoRapido: () => void;
  desativarAcessoRapido: () => Promise<void>;
};

const Ctx = createContext<CtxType>({
  usuario: null, carregando: true, erroSessao: '', bloqueado: false,
  emailBloqueio: null, oferecerBiometria: false,
  login: async () => {}, logout: async () => {}, setUsuario: () => {},
  desbloquear: async () => {}, entrarComCodigo: async () => {},
  ativarAcessoRapido: async () => {}, recusarAcessoRapido: () => {},
  desativarAcessoRapido: async () => {},
});

export const useAuth = () => useContext(Ctx);

export function tipoDoUsuario(u: Usuario | null): 'FREELA' | 'CONTRATANTE' | 'DUAL' | 'ADMIN' {
  const chave = String(u?.tipo_chave || '').toUpperCase();
  if (chave === 'CONTRATANTE' || chave === 'DUAL' || chave === 'ADMIN' || chave === 'SUPER_ADMIN') {
    return chave === 'SUPER_ADMIN' ? 'ADMIN' : (chave as any);
  }
  if ((u?.nivel_permissao || 0) >= 80) return 'ADMIN';
  return 'FREELA';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroSessao, setErroSessao] = useState('');
  const [bloqueado, setBloqueado] = useState(false);
  const [emailBloqueio, setEmailBloqueio] = useState<string | null>(null);
  const [oferecerBiometria, setOferecerBiometria] = useState(false);

  const validarSessao = useCallback(async () => {
    const d = await apiFetch('/api/auth/me');
    const u = d?.data?.id ? d.data : d?.usuario;
    if (!u?.id) throw Object.assign(new Error('Sessão inválida'), { status: 401 });
    setUsuario(u);
    return u as Usuario;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (await biometriaAtiva()) {
          setEmailBloqueio(await emailBiometria());
          setBloqueado(true);
          return;
        }
        if (await getToken()) await validarSessao();
      } catch (e: any) {
        if (e?.status === 401) { await clearAuth(); setUsuario(null); }
        else setErroSessao('Não foi possível validar sua sessão. Verifique a conexão e abra o app de novo.');
      } finally {
        setCarregando(false);
      }
    })();
  }, [validarSessao]);

  const login = async (resposta: any) => {
    const token = resposta?.token || resposta?.data?.token;
    const u = resposta?.usuario?.id ? resposta.usuario
      : resposta?.data?.usuario?.id ? resposta.data.usuario
      : resposta?.data?.id ? resposta.data : null;
    if (!token || !u?.id) throw new Error('Validação ok, mas a API não devolveu token/usuário');
    await setToken(token);
    setUsuario(u);
    setBloqueado(false);
    // Depois do primeiro login, oferece digital/PIN se o aparelho tiver.
    const [ativa, sensor] = await Promise.all([biometriaAtiva(), biometriaDisponivel()]);
    setOferecerBiometria(!ativa && sensor.disponivel);
  };

  const desbloquear = async () => {
    const { token } = await desbloquearComBiometria();
    await setToken(token);
    try {
      await validarSessao();
      setBloqueado(false);
    } catch (e: any) {
      if (e?.status === 401) {
        await desativarBiometria();
        await clearAuth();
        setBloqueado(false);
        throw new Error('Sua sessão expirou. Entre com o código do e-mail.');
      }
      throw e;
    }
  };

  const entrarComCodigo = async () => {
    await desativarBiometria();
    await clearAuth();
    setBloqueado(false);
    setUsuario(null);
  };

  const ativarAcessoRapido = async () => {
    const token = await getToken();
    if (!usuario?.email || !token) throw new Error('Sessão não encontrada para ativar o acesso rápido');
    await ativarBiometria(usuario.email, token);
    setOferecerBiometria(false);
  };

  const recusarAcessoRapido = () => setOferecerBiometria(false);

  const desativarAcessoRapido = async () => {
    await desativarBiometria();
    setOferecerBiometria(false);
  };

  const logout = async () => {
    // Sair mantem o acesso rapido? Nao: logout apaga a sessao do cofre,
    // para a proxima pessoa no aparelho nao entrar com a digital.
    await desativarBiometria();
    await clearAuth();
    setUsuario(null);
    setBloqueado(false);
    setOferecerBiometria(false);
  };

  return (
    <Ctx.Provider value={{
      usuario, carregando, erroSessao, bloqueado, emailBloqueio, oferecerBiometria,
      login, logout, setUsuario, desbloquear, entrarComCodigo,
      ativarAcessoRapido, recusarAcessoRapido, desativarAcessoRapido,
    }}>
      {children}
    </Ctx.Provider>
  );
}
