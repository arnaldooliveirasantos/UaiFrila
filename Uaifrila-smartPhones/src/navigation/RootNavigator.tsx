import React from 'react';
import { ActivityIndicator, StatusBar, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { TelaInicial } from '../screens/auth/TelaInicial';
import { TelaLogin } from '../screens/auth/TelaLogin';
import { TelaCodigo } from '../screens/auth/TelaCodigo';
import { TelaCadastro } from '../screens/auth/TelaCadastro';
import { TelaBloqueio } from '../screens/auth/TelaBloqueio';
import { TabNavigator } from './TabNavigator';
import { TelaHome } from '../screens/app/TelaHome';
import { TelaDetalheVaga } from '../screens/app/TelaDetalheVaga';
import { TelaCandidatos } from '../screens/app/TelaCandidatos';
import { TelaNotificacoes } from '../screens/app/TelaNotificacoes';
import { TelaTransacoes } from '../screens/app/TelaTransacoes';
import { TelaMinhasFuncoes } from '../screens/app/TelaMinhasFuncoes';
import { TelaDadosPix } from '../screens/app/TelaDadosPix';
import { TelaCodigoFreela } from '../screens/app/TelaCodigoFreela';
import { TelaPerfilFreela } from '../screens/app/TelaPerfilFreela';
import { TelaChatConversa } from '../screens/app/TelaChatConversa';
import { OferecerBiometria } from '../components/OferecerBiometria';

const Stack = createNativeStackNavigator();

const linking = {
  prefixes: ['uaifrila://', 'https://uaifrila.com.br'],
  config: { screens: { Codigo: 'validar', Login: 'login', Cadastro: 'cadastro', App: 'app' } },
};

export function RootNavigator() {
  const { usuario, carregando, bloqueado, erroSessao } = useAuth();
  const { palette, isDark, styles } = useTheme();

  if (carregando) {
    return (
      <View style={[styles.screen, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }]}>
        <ActivityIndicator size="large" color={palette.accent} />
        {!!erroSessao && <Text style={[styles.body, { marginTop: 16, textAlign: 'center' }]}>{erroSessao}</Text>}
      </View>
    );
  }

  const temaNavegacao = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: palette.accent,
      background: palette.bg,
      card: palette.tabBg,
      text: palette.text,
      border: palette.tabBorder,
      notification: palette.accent,
    },
  };

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={palette.bg} />
      <NavigationContainer linking={linking} theme={temaNavegacao}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {bloqueado ? (
            <Stack.Screen name="Bloqueio" component={TelaBloqueio} />
          ) : usuario ? (
            <>
              <Stack.Screen name="App" component={TabNavigator} />
              <Stack.Screen name="Home" component={TelaHome} />
              <Stack.Screen name="DetalheVaga" component={TelaDetalheVaga} />
              <Stack.Screen name="Candidatos" component={TelaCandidatos} />
              <Stack.Screen name="Notificacoes" component={TelaNotificacoes} />
              <Stack.Screen name="Transacoes" component={TelaTransacoes} />
              <Stack.Screen name="MinhasFuncoes" component={TelaMinhasFuncoes} />
              <Stack.Screen name="DadosPix" component={TelaDadosPix} />
              <Stack.Screen name="CodigoFreela" component={TelaCodigoFreela} />
              <Stack.Screen name="PerfilFreela" component={TelaPerfilFreela} />
              <Stack.Screen name="ChatConversa" component={TelaChatConversa} />
            </>
          ) : (
            <>
              <Stack.Screen name="Inicial" component={TelaInicial} />
              <Stack.Screen name="Login" component={TelaLogin} />
              <Stack.Screen name="Codigo" component={TelaCodigo} />
              <Stack.Screen name="Cadastro" component={TelaCadastro} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
      {!!usuario && <OferecerBiometria />}
    </>
  );
}
