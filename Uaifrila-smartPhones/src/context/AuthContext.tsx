import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, clearAuth, getToken, setToken } from '../services/api';
import { BiometriaService } from '../services/BiometriaService';
export type Usuario = { id: number; email: string; nome?: string; tipo_chave?: string; tipo?: any; foto?: string };
type CtxType = {
  usuario: Usuario | null; carregando: boolean; precisaBiometria: boolean;
  login: (d: any) => Promise<void>; loginComBiometria: () => Promise<void>;
  concluirBiometria: () => Promise<void>; pularBiometria: () => void;
  logout: () => Promise<void>; setUsuario: (u: Usuario | null) => void;
};
const Ctx = createContext<CtxType>({ usuario: null, carregando: true, precisaBiometria: false, login: async () => {}, loginComBiometria: async () => {}, concluirBiometria: async () => {}, pularBiometria: () => {}, logout: async () => {}, setUsuario: () => {} });
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [precisaBiometria, setPrecisaBiometria] = useState(false);
  useEffect(() => { (async () => {
    try {
      if (await getToken()) {
        const d = await apiFetch('/api/auth/me');
        const u = d?.data?.id ? d.data : d?.usuario ?? d;
        if (!u?.id) throw new Error('Sessao invalida');
        setUsuario(u);
        // Sessao restaurada: se biometria ja foi ativada, exige digital/PIN antes de entrar.
        if (await BiometriaService.estaAtiva()) setPrecisaBiometria(true);
      }
    } catch (e) { await clearAuth(); setUsuario(null); setPrecisaBiometria(false); }
    finally { setCarregando(false); }
  })(); }, []);
  const login = async (d: any) => {
    const token = d?.token || d?.data?.token;
    const u = d?.usuario?.id ? d.usuario : d?.data?.usuario?.id ? d.data.usuario : d?.data?.id ? d.data : null;
    if (!token || !u?.id) throw new Error('Validacao ok, mas sem token/usuario');
    await setToken(token); setUsuario(u);
    // Primeiro login: oferece ativar digital/PIN. Login seguinte: o gate acima exige autenticar.
    if (!(await BiometriaService.estaAtiva())) setPrecisaBiometria(true);
  };
  const loginComBiometria = async () => {
    const t = await BiometriaService.autenticar();
    await setToken(t);
    const d = await apiFetch('/api/auth/me');
    const u = d?.data?.id ? d.data : d?.usuario ?? d;
    if (!u?.id) throw new Error('Sessao invalida');
    setUsuario(u); setPrecisaBiometria(false);
  };
  const concluirBiometria = async () => { await BiometriaService.ativar(); setPrecisaBiometria(false); };
  const pularBiometria = () => setPrecisaBiometria(false);
  const logout = async () => { await clearAuth(); setUsuario(null); setPrecisaBiometria(false); };
  return <Ctx.Provider value={{ usuario, carregando, precisaBiometria, login, loginComBiometria, concluirBiometria, pularBiometria, logout, setUsuario }}>{children}</Ctx.Provider>;
}
