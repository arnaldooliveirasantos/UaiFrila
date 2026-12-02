import React from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {ThemeProvider} from './context/ThemeContext';
import {AuthProvider} from './context/AuthContext';
import {RootNavigator} from './navigation/RootNavigator';
// Slides da landing (Modelo C - stories): vivem em
// screens/auth/TelaInicial.tsx (primeira tela de quem nao esta logado),
// com headerShown: false no RootNavigator — sem navbar, so Cadastro / Entrar.
// Este App.tsx nao precisou mudar: ele so monta os providers e o RootNavigator.
// O carrossel le GET /api/slides?origem=app (publico, sem token).
export default function App(){return <SafeAreaProvider><ThemeProvider><AuthProvider><RootNavigator/></AuthProvider></ThemeProvider></SafeAreaProvider>;}
