import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth, tipoDoUsuario } from '../context/AuthContext';
import { Icone } from '../components/Icone';
import { TelaMural } from '../screens/app/TelaMural';
import { TelaTrampos } from '../screens/app/TelaTrampos';
import { TelaPublicar } from '../screens/app/TelaPublicar';
import { TelaGanhos } from '../screens/app/TelaGanhos';
import { TelaChat } from '../screens/app/TelaChat';
import { TelaPerfil } from '../screens/app/TelaPerfil';

const Tab = createBottomTabNavigator();

// Menu na aba inferior, SO ICONES (sem texto), como pedido.
// Abas por tipo, igual ao menu do frontend:
// - FREELA: Mural, Trampos, Ganhos, Chat, Perfil
// - CONTRATANTE: Mural, Trampos, Publicar, Chat, Perfil
// - DUAL/ADMIN: Mural, Trampos, Publicar, Ganhos, Chat, Perfil
const ICONES: Record<string, string> = {
  Mural: 'list',
  Trampos: 'briefcase',
  Publicar: 'plus-circle',
  Ganhos: 'dollar-sign',
  Chat: 'message-circle',
  Perfil: 'user',
};

export function TabNavigator() {
  const { palette } = useTheme();
  const { usuario } = useAuth();
  const tipo = tipoDoUsuario(usuario);
  const insets = useSafeAreaInsets();
  const podePublicar = tipo === 'CONTRATANTE' || tipo === 'DUAL' || tipo === 'ADMIN';
  const temGanhos = tipo === 'FREELA' || tipo === 'DUAL' || tipo === 'ADMIN';

  return (
    <Tab.Navigator
      screenOptions={({ route }: any) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: palette.tabActive,
        tabBarInactiveTintColor: palette.tabInactive,
        tabBarIcon: ({ color, focused }: any) => (
          <Icone nome={ICONES[route.name] || 'circle'} tamanho={focused ? 28 : 25} cor={color} />
        ),
        tabBarStyle: {
          backgroundColor: palette.tabBg,
          borderTopWidth: 2,
          borderTopColor: palette.tabBorder,
          elevation: 0,
          shadowOpacity: 0,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
      })}>
      <Tab.Screen name="Mural" component={TelaMural} options={{ tabBarAccessibilityLabel: 'Mural de vagas' }} />
      <Tab.Screen name="Trampos" component={TelaTrampos} options={{ tabBarAccessibilityLabel: 'Meus trampos' }} />
      {podePublicar && (
        <Tab.Screen name="Publicar" component={TelaPublicar} options={{ tabBarAccessibilityLabel: 'Publicar vaga' }} />
      )}
      {temGanhos && (
        <Tab.Screen name="Ganhos" component={TelaGanhos} options={{ tabBarAccessibilityLabel: 'Meus ganhos' }} />
      )}
      <Tab.Screen name="Chat" component={TelaChat} options={{ tabBarAccessibilityLabel: 'Chat' }} />
      <Tab.Screen name="Perfil" component={TelaPerfil} options={{ tabBarAccessibilityLabel: 'Meu perfil' }} />
    </Tab.Navigator>
  );
}
