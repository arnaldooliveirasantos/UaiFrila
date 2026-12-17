import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { TelaInicial } from '../screens/auth/TelaInicial';
import { TelaLogin } from '../screens/auth/TelaLogin';
import { TelaCodigo } from '../screens/auth/TelaCodigo';
import { TelaCadastro } from '../screens/auth/TelaCadastro';
import { TabNavigator } from './TabNavigator';
import { TelaDetalheVaga } from '../screens/app/TelaDetalheVaga';
import { FeedTrampos } from '../screens/FeedTrampos';
import { DetalheTrampo } from '../screens/DetalheTrampo';
import { PerfilFreela } from '../screens/PerfilFreela';
import { PublicarVagaPassos } from '../screens/PublicarVagaPassos';
import { ChatTrampo } from '../screens/ChatTrampo';
import { Carteira } from '../screens/Carteira';
const Stack = createNativeStackNavigator();
const linking = { prefixes: ['uaifrila://', 'https://uaifrila.com.br'], config: { screens: { Codigo: 'validar', Login: 'login', Cadastro: 'cadastro', App: 'app' } } };
export function RootNavigator() {
  const { usuario, carregando } = useAuth();
  const { theme, isDark } = useTheme();
  if (carregando) return null;
  return <><StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.bg} />
  <NavigationContainer linking={linking} theme={{ dark: isDark, colors: { primary: '#FFC700', background: theme.bg, card: theme.tabBg, text: theme.text, border: theme.tabBorder, notification: '#FFC700' } }}><Stack.Navigator screenOptions={{ headerShown: false }}>
    {usuario ? (<>
      <Stack.Screen name='App' component={TabNavigator} />
      <Stack.Screen name='DetalheVaga' component={TelaDetalheVaga} />
      <Stack.Screen name='FeedTrampos' component={FeedTrampos} />
      <Stack.Screen name='DetalheTrampo' component={DetalheTrampo} />
      <Stack.Screen name='PerfilFreela' component={PerfilFreela} />
      <Stack.Screen name='PublicarVagaPassos' component={PublicarVagaPassos} />
      <Stack.Screen name='ChatTrampo' component={ChatTrampo} />
      <Stack.Screen name='Carteira' component={Carteira} />
    </>) : (<>
      <Stack.Screen name='Inicial' component={TelaInicial} />
      <Stack.Screen name='Login' component={TelaLogin} />
      <Stack.Screen name='Codigo' component={TelaCodigo} />
      <Stack.Screen name='Cadastro' component={TelaCadastro} />
    </>)}
  </Stack.Navigator></NavigationContainer></>;
}
