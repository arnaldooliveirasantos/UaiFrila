import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { TelaHome, TelaMural, TelaPublicar, TelaTrampos } from '../screens/app/TelasApp';
import { TelaPerfil } from '../screens/app/TelaPerfil';
const Tab = createBottomTabNavigator();
// ABAS COM EMOJI — nao dependem de fonte externa.
// ANTES: react-native-vector-icons (fonte nao embutida no build) => todo
// icone aparecia como um quadrado com X, e a aba PUBLICAR nem tinha icone.
// Emoji renderiza em qualquer aparelho, sem instalar fonte.
// BORDA: uma unica linha de 1px na cor da borda do tema (antes: 2px branca,
// que era a faixa branca grossa do print) + sem sombra do Android
// (elevation 0 — a sombra virava a faixa cinza embaixo).
// AREA SEGURA: paddingBottom com insets.bottom — antes o app desenhava por
// tras da barra de navegacao do Android, e os botoes do sistema (III e <)
// apareciam no meio das abas.
const EMOJI: Record<string, string> = { Home: '🏠', Mural: '📋', Publicar: '➕', Trampos: '💼', Perfil: '👤' };
export function TabNavigator() {
  const { theme } = useTheme(); const { usuario } = useAuth();
  const tipo = (usuario?.tipo_chave || 'FREELA').toString().toUpperCase();
  const insets = useSafeAreaInsets();
  return (<Tab.Navigator screenOptions={({ route }: any) => ({
    headerShown: false, tabBarShowLabel: true,
    tabBarActiveTintColor: theme.tabActive, tabBarInactiveTintColor: theme.subtitle,
    tabBarLabelStyle: { fontSize: 11, fontWeight: '900', textTransform: 'uppercase' },
    tabBarIcon: ({ focused }: any) => (<Text style={{ fontSize: 22, opacity: focused ? 1 : 0.65 }}>{EMOJI[route.name] || '•'}</Text>),
    tabBarStyle: { backgroundColor: theme.tabBg, borderTopWidth: 1, borderTopColor: theme.tabBorder, elevation: 0, shadowOpacity: 0, height: 64 + insets.bottom, paddingBottom: 8 + insets.bottom, paddingTop: 6 },
  })}>
    <Tab.Screen name="Home" component={TelaHome} options={{ tabBarLabel: 'Início' }} />
    <Tab.Screen name="Mural" component={TelaMural} options={{ tabBarLabel: 'Mural' }} />
    {tipo !== 'FREELA' && <Tab.Screen name="Publicar" component={TelaPublicar} options={{ tabBarLabel: 'Publicar' }} />}
    <Tab.Screen name="Trampos" component={TelaTrampos} options={{ tabBarLabel: 'Trampos' }} />
    <Tab.Screen name="Perfil" component={TelaPerfil} options={{ tabBarLabel: 'Perfil' }} />
  </Tab.Navigator>);
}
