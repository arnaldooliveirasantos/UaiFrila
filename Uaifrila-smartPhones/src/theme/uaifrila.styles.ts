// UAI FRILA - SISTEMA CENTRAL DE ESTILOS (smartPhones)
// Espelho do frontend web (uaifrila-frontend/src/styles/uaifrila.styles.ts):
// mesmas cores, mesma tipografia, mesmas bordas de 2px e sombras duras.
// REGRA: nenhuma tela com cor hardcoded; tudo vem daqui via useTheme().
// Respiro lateral: Spacing.screen (20) em toda tela — texto nunca colado
// na borda.
import { StyleSheet } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export const Colors = {
  primary: '#0066FF',
  accent: '#FFC700',
  mustard: '#CC9900',
  danger: '#E53935',
  success: '#00C851',
  light: {
    bgPage: '#F7E8C3', // #CC990038 do web sobre branco
    bgCard: '#FFFFFF',
    text: '#000000',
    subtitle: '#3F3F46',
    border: '#000000',
    inputBg: '#FFFFFF',
    shadow: '#000000',
  },
  dark: {
    bgPage: '#000000',
    bgCard: '#18181B', // zinc-900 do web
    text: '#FFFFFF',
    subtitle: '#D4D4D8',
    border: '#FFFFFF',
    inputBg: '#18181B',
    shadow: 'rgba(255,255,255,0.1)',
  },
} as const;

export const Spacing = { screen: 20, card: 16, gap: 12 } as const;

// Tipografia igual ao web (Typography): h1 24/900, h2 20/900, h3 14/900,
// label 10/900 caixa alta, body 14, bodySmall 12, caption 10.
export const Typography = {
  h1: { fontSize: 24, fontWeight: '900' as const, textTransform: 'uppercase' as const, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '900' as const, textTransform: 'uppercase' as const },
  h3: { fontSize: 14, fontWeight: '900' as const, textTransform: 'uppercase' as const },
  label: { fontSize: 10, fontWeight: '900' as const, textTransform: 'uppercase' as const, letterSpacing: 1 },
  body: { fontSize: 14, fontWeight: '500' as const },
  bodySmall: { fontSize: 12 },
  caption: { fontSize: 10, fontWeight: '700' as const, opacity: 0.6 },
};

export type Paleta = {
  bg: string; card: string; text: string; subtitle: string; border: string;
  inputBg: string; inputText: string; primary: string; primaryText: string;
  accent: string; danger: string; success: string; link: string;
  placeholder: string; tracoInativo: string;
  tabBg: string; tabBorder: string; tabActive: string; tabInactive: string;
  secondary: string; secondaryText: string; errorBg: string; errorText: string;
};

export function paleta(isDark: boolean): Paleta {
  const c = isDark ? Colors.dark : Colors.light;
  return {
    bg: c.bgPage, card: c.bgCard, text: c.text, subtitle: c.subtitle,
    border: c.border, inputBg: c.inputBg, inputText: c.text,
    primary: isDark ? Colors.primary : '#000000', primaryText: '#FFFFFF',
    accent: Colors.accent, danger: Colors.danger, success: Colors.success,
    link: Colors.primary, placeholder: isDark ? '#71717A' : '#A1A1AA',
    tracoInativo: isDark ? '#3F3F46' : '#D4D4D8',
    tabBg: c.bgCard, tabBorder: c.border,
    tabActive: isDark ? Colors.accent : '#000000',
    tabInactive: isDark ? '#A1A1AA' : '#71717A',
    secondary: c.bgCard, secondaryText: c.text,
    errorBg: Colors.danger, errorText: '#FFFFFF',
  };
}

export function criarStyles(isDark: boolean) {
  const c = isDark ? Colors.dark : Colors.light;
  const p = paleta(isDark);
  const sombra = {
    shadowColor: c.shadow, shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1, shadowRadius: 0, elevation: 4,
  };
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bgPage },
    scroll: {
      flexGrow: 1, backgroundColor: c.bgPage,
      paddingHorizontal: Spacing.screen, paddingTop: 16, paddingBottom: 32,
    },
    title: { ...Typography.h1, color: c.text, marginBottom: 8 },
    subtitle: { ...Typography.body, color: p.subtitle, marginBottom: 12 },
    body: { ...Typography.body, color: c.text },
    bodySmall: { ...Typography.bodySmall, color: c.text },
    caption: { ...Typography.caption, color: c.text },
    card: {
      backgroundColor: c.bgCard, borderWidth: 2, borderColor: c.border,
      padding: Spacing.card, marginBottom: 12, ...sombra,
    },
    cardSmall: {
      backgroundColor: c.bgCard, borderWidth: 2, borderColor: c.border,
      padding: 12, marginBottom: 12,
      shadowColor: c.shadow, shadowOffset: { width: 4, height: 4 },
      shadowOpacity: 1, shadowRadius: 0, elevation: 3,
    },
    cardHighlight: {
      backgroundColor: Colors.accent, borderWidth: 4, borderColor: '#000000',
      padding: Spacing.card, marginBottom: 12,
      shadowColor: '#000000', shadowOffset: { width: 8, height: 8 },
      shadowOpacity: 1, shadowRadius: 0, elevation: 5,
    },
    label: { ...Typography.label, color: c.text, marginBottom: 6 },
    input: {
      height: 48, borderWidth: 2, borderColor: c.border,
      backgroundColor: c.inputBg, color: c.text,
      paddingHorizontal: 14, fontSize: 14, marginBottom: 12,
    },
    textarea: {
      minHeight: 100, borderWidth: 2, borderColor: c.border,
      backgroundColor: c.inputBg, color: c.text,
      paddingHorizontal: 14, paddingVertical: 12, fontSize: 14,
      marginBottom: 12, textAlignVertical: 'top',
    },
    linkText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
    errorBox: {
      backgroundColor: Colors.danger, borderWidth: 2, borderColor: '#000000',
      padding: 12, marginBottom: 12,
    },
    errorText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
    successBox: {
      backgroundColor: Colors.success, borderWidth: 2, borderColor: '#000000',
      padding: 12, marginBottom: 12,
    },
    successText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
    buttonPrimary: {
      backgroundColor: p.primary, borderWidth: 2, borderColor: p.primary,
      paddingVertical: 16, paddingHorizontal: 16, alignItems: 'center',
    },
    buttonPrimaryText: {
      color: p.primaryText, fontWeight: '900', fontSize: 14,
      textTransform: 'uppercase',
    },
    buttonSecondary: {
      backgroundColor: c.bgCard, borderWidth: 2, borderColor: c.border,
      paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center',
    },
    buttonSecondaryText: {
      color: c.text, fontWeight: '900', fontSize: 12,
      textTransform: 'uppercase',
    },
    buttonWarning: {
      backgroundColor: Colors.accent, borderWidth: 2, borderColor: '#000000',
      paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center',
    },
    buttonWarningText: {
      color: '#000000', fontWeight: '900', fontSize: 12,
      textTransform: 'uppercase',
    },
    buttonDanger: {
      backgroundColor: Colors.danger, borderWidth: 2, borderColor: '#000000',
      paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center',
    },
    buttonDangerText: {
      color: '#FFFFFF', fontWeight: '900', fontSize: 12,
      textTransform: 'uppercase',
    },
    badge: {
      backgroundColor: Colors.success, borderWidth: 2, borderColor: '#000000',
      paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start',
    },
    badgeText: { color: '#FFFFFF', fontWeight: '900', fontSize: 11 },
    chip: {
      borderWidth: 2, borderColor: c.border, backgroundColor: c.bgCard,
      paddingHorizontal: 12, paddingVertical: 8,
    },
    chipAtivo: {
      borderWidth: 2, borderColor: '#000000', backgroundColor: Colors.accent,
      paddingHorizontal: 12, paddingVertical: 8,
    },
    chipText: { color: c.text, fontWeight: '900', fontSize: 12 },
    chipTextAtivo: { color: '#000000', fontWeight: '900', fontSize: 12 },
    linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    barraInferior: {
      position: 'absolute', left: 0, right: 0, bottom: 0,
      paddingHorizontal: Spacing.screen, paddingVertical: 12,
      borderTopWidth: 2, borderTopColor: c.border, backgroundColor: c.bgCard,
    },
  });
}

export type AppStyles = ReturnType<typeof criarStyles>;
