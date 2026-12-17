import React from 'react';
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { Icone } from './Icone';

// Casca de toda tela: area segura + respiro lateral (styles.scroll,
// paddingHorizontal 20) para o texto nunca encostar na borda.
export function TelaBase({ titulo, subtitulo, navigation, voltar, atualizando, onAtualizar, children, rodape }: {
  titulo?: string; subtitulo?: string; navigation?: any; voltar?: boolean;
  atualizando?: boolean; onAtualizar?: () => void;
  children: React.ReactNode; rodape?: React.ReactNode;
}) {
  const { styles, palette } = useTheme();
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, rodape ? { paddingBottom: 120 } : null]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onAtualizar ? <RefreshControl refreshing={!!atualizando} onRefresh={onAtualizar} colors={[palette.accent]} /> : undefined}>
        {voltar && navigation ? (
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Voltar"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginBottom: 12, paddingVertical: 4 }}>
            <Icone nome="arrow-left" tamanho={20} />
            <Text style={styles.linkText}>Voltar</Text>
          </TouchableOpacity>
        ) : null}
        {titulo ? <Text style={styles.title}>{titulo}</Text> : null}
        {subtitulo ? <Text style={styles.subtitle}>{subtitulo}</Text> : null}
        {children}
      </ScrollView>
      {rodape}
    </SafeAreaView>
  );
}

// Barra fixa no rodape. paddingBottom soma o inset inferior do
// aparelho para os botoes nao ficarem por baixo dos botoes de
// navegacao do Android. Em tela de aba (tab bar ja acima dos botoes
// do sistema), passar comTabBar para nao duplicar o espaco.
export function BarraInferior({ children, comTabBar }: {
  children: React.ReactNode; comTabBar?: boolean;
}) {
  const { styles } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.barraInferior, { paddingBottom: 12 + (comTabBar ? 0 : insets.bottom) }]}>
      {children}
    </View>
  );
}
