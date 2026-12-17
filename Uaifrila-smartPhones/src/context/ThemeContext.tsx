// Tema do app — segue a configuracao do DISPOSITIVO (claro/escuro).
// ANTES: o tema nao acompanhava o aparelho. Com o celular no modo
// CLARO, a tela ficava com fundo claro e texto BRANCO (invisivel),
// e os inputs pretos — era o tema escuro aplicado num fundo claro.
// AGORA: useColorScheme() do React Native le o modo do dispositivo
// e reage na hora quando o usuario troca claro/escuro no celular.
// Nenhuma cor fixa de texto: toda cor de texto vem da paleta do
// esquema ativo, entao claro = fundo claro + texto escuro,
// escuro = fundo escuro + texto claro. Sempre com contraste.
// Contrato mantido: useTheme() -> { styles, theme, scheme, isDark }.
// As chaves de styles sao as que as telas ja usam.
import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, useColorScheme, StatusBar, Platform } from 'react-native';

export type Scheme = 'light' | 'dark';

const paletas = {
  light: {
    bg: '#F2F2F2', card: '#FFFFFF', text: '#1A1A1A', subtitle: '#555555',
    border: '#DDDDDD', inputBg: '#FFFFFF', inputText: '#1A1A1A',
    primary: '#FFC700', primaryText: '#000000',
    tabActive: '#A67C00', tabBg: '#FFFFFF', tabBorder: '#DDDDDD',
    secondary: '#1A1A1A', secondaryText: '#FFFFFF',
    errorBg: '#FDECEC', errorText: '#B00020', link: '#0066FF',
    placeholder: '#888888', tracoInativo: '#D4D4D8',
  },
  dark: {
    bg: '#121212', card: '#1E1E1E', text: '#FFFFFF', subtitle: '#CCCCCC',
    border: '#333333', inputBg: '#1E1E1E', inputText: '#FFFFFF',
    primary: '#FFC700', primaryText: '#000000',
    tabActive: '#FFC700', tabBg: '#1E1E1E', tabBorder: '#333333',
    secondary: '#FFFFFF', secondaryText: '#111111',
    errorBg: '#3A1A1A', errorText: '#FF8A80', link: '#7AB4FF',
    placeholder: '#999999', tracoInativo: '#444444',
  },
} as const;

function criarStyles(c: (typeof paletas)['light']) {
  return StyleSheet.create({
    scroll: { flexGrow: 1, padding: 16, paddingTop: (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0) + 16, backgroundColor: c.bg },
    title: { fontSize: 24, fontWeight: '900', color: c.text, marginBottom: 8 },
    subtitle: { fontSize: 16, color: c.subtitle, marginBottom: 16 },
    card: { backgroundColor: c.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: c.border },
    label: { fontSize: 14, fontWeight: '700', color: c.text, marginBottom: 6, textTransform: 'uppercase' },
    input: { backgroundColor: c.inputBg, color: c.inputText, borderWidth: 1, borderColor: c.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, marginBottom: 12 },
    linkText: { color: c.link, fontWeight: '700' },
    errorBox: { backgroundColor: c.errorBg, borderRadius: 8, padding: 12, marginBottom: 12 },
    errorText: { color: c.errorText, fontSize: 14 },
    buttonPrimary: { backgroundColor: c.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
    buttonPrimaryText: { color: c.primaryText, fontWeight: '900', fontSize: 16, textTransform: 'uppercase' },
    buttonSecondary: { backgroundColor: c.secondary, borderRadius: 8, paddingVertical: 16, alignItems: 'center' },
    buttonSecondaryText: { color: c.secondaryText, fontWeight: '900', fontSize: 16, textTransform: 'uppercase' },
  });
}

type Tema = { styles: ReturnType<typeof criarStyles>; theme: (typeof paletas)['light']; scheme: Scheme; isDark: boolean };
const Ctx = createContext<Tema | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // useColorScheme() segue o dispositivo e atualiza sozinho quando o
  // usuario troca claro/escuro no celular. null (sem preferencia) = claro.
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const value = useMemo(() => {
    const theme = paletas[scheme];
    return { styles: criarStyles(theme), theme, scheme, isDark: scheme === 'dark' };
  }, [scheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): Tema {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme fora do ThemeProvider');
  return v;
}
