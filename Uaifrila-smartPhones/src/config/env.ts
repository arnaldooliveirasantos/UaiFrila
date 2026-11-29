// Bare React Native (sem Expo): process.env / EXPO_PUBLIC_* NAO existem aqui.
// Defina __UAIFRILA_API_URL__ no babel.config.js / metro (ex: via react-native-config)
// ou no index.js antes de importar App. Sem isso, api.ts lanca erro explicito.
export const API_URL: string | undefined =
  (globalThis as any).__UAIFRILA_API_URL__ ??
  (typeof process !== 'undefined' ? (process as any).env?.UAIFRILA_API_URL : undefined);
