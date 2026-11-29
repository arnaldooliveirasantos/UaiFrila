import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { AppButton } from '../../components/AppButton';
export { TelaMural } from './TelaMural';
// TelasApp agora so tem Home/Publicar/Trampos. Mural foi para TelaMural.tsx (um arquivo por tela).
export function TelaHome({ navigation }: any) {
  const { styles } = useTheme(); const { usuario, logout } = useAuth();
  const tipo = (usuario?.tipo_chave || 'FREELA').toString().toUpperCase();
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Inicio</Text>
      <Text style={styles.subtitle}>Ola, {usuario?.nome || usuario?.email} - Perfil: {tipo}</Text>
      <View style={styles.cardHighlight}><Text style={styles.label}>Acao rapida</Text><Text style={styles.subtitle}>{tipo === 'CONTRATANTE' ? 'Publique uma vaga e receba candidatos.' : 'Veja o Mural e candidate-se para trampos perto de voce.'}</Text></View>
      <AppButton title={tipo === 'CONTRATANTE' ? 'Publicar vaga' : 'Ver Mural'} onPress={() => navigation.navigate(tipo === 'CONTRATANTE' ? 'Publicar' : 'Mural')} />
      <View style={{ height: 12 }} />
      <AppButton title='Meus Trampos' variant='secondary' onPress={() => navigation.navigate('Trampos')} />
      <View style={{ height: 12 }} />
      <AppButton title='Sair' variant='secondary' onPress={async () => { await logout(); }} />
    </ScrollView>
  );
}
export function TelaPublicar({ navigation }: any) {
  const { styles } = useTheme();
  return (<ScrollView contentContainerStyle={styles.scroll}><Text style={styles.title}>Publicar Vaga</Text><Text style={styles.subtitle}>Publicacao em etapas, igual ao frontend web.</Text><View style={{ height: 12 }} /><AppButton title='Comecar' onPress={() => navigation.navigate('PublicarEtapas')} /></ScrollView>);
}
export function TelaTrampos() {
  const { styles } = useTheme();
  return (<ScrollView contentContainerStyle={styles.scroll}><Text style={styles.title}>Meus Trampos</Text><Text style={styles.subtitle}>Lista vem da API (/api/vagas/minhas). Sem dados inventados.</Text></ScrollView>);
}
