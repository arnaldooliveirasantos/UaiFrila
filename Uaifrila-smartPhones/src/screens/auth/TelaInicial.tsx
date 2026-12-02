import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Logo } from '../../components/Logo';
import { AppButton } from '../../components/AppButton';
import { CarrosselSlidesStories } from '../../components/CarrosselSlidesStories';

// Tela inicial do app (antes do login/cadastro): slides Modelo C (stories)
// no topo, depois Cadastro / Entrar. Sem navbar aqui — o Stack ja esta com
// headerShown: false e esta e a primeira tela de quem nao esta logado.
export function TelaInicial({ navigation }: any) {
  const { styles } = useTheme();
  // Destino vem da TABELA (slide_acoes_botao.destino_app), formato
  // "Tela" ou "Tela:parametro" — ex.: "Cadastro:FREELA".
  // Fallback legado: se vier a chave antiga ("cadastro-freela"...),
  // resolve do mesmo jeito de antes.
  const irParaAcao = (destino: string) => {
    const [tela, param] = destino.split(':');
    if (tela === 'Cadastro') { navigation.navigate('Cadastro', param ? { tipo: param } : undefined); return; }
    if (tela === 'Login') { navigation.navigate('Login'); return; }
    if (destino === 'cadastro-freela') { navigation.navigate('Cadastro', { tipo: 'FREELA' }); return; }
    if (destino === 'cadastro-contratante') { navigation.navigate('Cadastro', { tipo: 'CONTRATANTE' }); return; }
    navigation.navigate('Login');
  };
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Logo />
      <Text style={[styles.title, { textAlign: 'center', marginTop: 16 }]}>Trampe perto de você. Contrate sem enrolação.</Text>
      <Text style={[styles.subtitle, { textAlign: 'center' }]}>Publique vagas, encontre freelas e receba rápido.</Text>
      <CarrosselSlidesStories onAcao={irParaAcao} />
      <AppButton title="Cadastro" onPress={() => navigation.navigate('Cadastro')} />
      <View style={{ height: 12 }} />
      <AppButton title="Entrar" variant="secondary" onPress={() => navigation.navigate('Login')} />
    </ScrollView>
  );
}
