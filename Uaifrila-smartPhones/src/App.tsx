import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { RootNavigator } from './navigation/RootNavigator';

// Providers iguais aos do frontend: tema (Styles/Context) + sessao.
// A tela inicial e a landing (slides), o menu fica na aba inferior
// so com icones e, apos o primeiro login, o app oferece entrar por
// digital/PIN do aparelho.
export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
