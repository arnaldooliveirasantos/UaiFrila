// ThemeContext do app — mesmo contrato do frontend web
// (uaifrila-frontend/src/context/ThemeContext.tsx):
// { theme: 'light'|'dark', toggleTheme, isDark, styles }.
// Diferenca de plataforma: no web o tema salvo vai no localStorage;
// aqui vai no AsyncStorage, com o esquema do aparelho como ponto de
// partida (igual ao prefers-color-scheme do web).
// `styles` sao os estilos React Native de theme/uaifrila.styles.ts
// (espelho do uaifrila.styles.ts do web) e `palette` expoe as cores
// soltas para tab bar, icones e fundos.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { criarStyles, paleta, AppStyles, Paleta, ThemeMode } from '../theme/uaifrila.styles';

const STORAGE_KEY = 'uaifrila:theme'; // mesma chave do web

type ThemeContextType = {
  theme: ThemeMode;
  toggleTheme: () => void;
  isDark: boolean;
  styles: AppStyles;
  palette: Paleta;
};

const Ctx = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const esquemaAparelho = useColorScheme();
  const [theme, setTheme] = useState<ThemeMode>(esquemaAparelho === 'dark' ? 'dark' : 'light');
  const [escolhidoPeloUsuario, setEscolhidoPeloUsuario] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((salvo) => {
        if (salvo === 'light' || salvo === 'dark') {
          setTheme(salvo);
          setEscolhidoPeloUsuario(true);
        }
      })
      .catch(() => { /* sem storage: segue o aparelho */ });
  }, []);

  // Sem escolha salva, acompanha o claro/escuro do aparelho.
  useEffect(() => {
    if (!escolhidoPeloUsuario) setTheme(esquemaAparelho === 'dark' ? 'dark' : 'light');
  }, [esquemaAparelho, escolhidoPeloUsuario]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const proximo: ThemeMode = prev === 'light' ? 'dark' : 'light';
      AsyncStorage.setItem(STORAGE_KEY, proximo).catch(() => { /* tema vale na sessao */ });
      return proximo;
    });
    setEscolhidoPeloUsuario(true);
  };

  const value = useMemo<ThemeContextType>(() => {
    const isDark = theme === 'dark';
    return { theme, toggleTheme, isDark, styles: criarStyles(isDark), palette: paleta(isDark) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeContextType {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme fora do ThemeProvider');
  return v;
}

// Mesmo nome do hook do web.
export const useUaiFrilaStyles = () => useTheme().styles;

export default Ctx;
