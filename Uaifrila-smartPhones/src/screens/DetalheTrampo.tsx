import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';
// APP — Detalhe do trampo. Recebe a vaga por navigation (route.params.vaga).
// Botao Candidatar chama POST /api/candidaturas { vaga_id }.
// NOVO MODELO: CTA em barra fixa inferior (preco + Quero esse trampo).
export function DetalheTrampo({ route, navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const v = route?.params?.vaga || {};
  const [enviando, setEnviando] = useState(false);
  const total = Number(v.valor_servico ?? v.valorServico ?? 0) + Number(v.valor_transporte ?? v.valorTransporte ?? 0);
  const candidatar = async () => {
    if (enviando) return;
    setEnviando(true);
    try { await apiFetch('/api/candidaturas', { method: 'POST', body: JSON.stringify({ vaga_id: v.id }) }); Alert.alert('Candidatura enviada', 'Acompanhe em Meus Trampos.'); }
    catch (e: any) { Alert.alert('Não foi possível candidatar', e?.message || 'Tente novamente'); }
    finally { setEnviando(false); }
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Text style={styles.linkText}>‹ Voltar</Text></TouchableOpacity>
        <Text style={styles.title}>{v.titulo || v.funcao || ('Vaga #' + v.id)}</Text>
        {!!v.descricao && <Text style={styles.subtitle}>{v.descricao}</Text>}
        <View style={styles.card}>
          <Text style={styles.label}>Valores</Text>
          <Text style={styles.subtitle}>Função: {v.funcao_nome || v.funcao || '-'}</Text>
          <Text style={styles.subtitle}>Valor do serviço: R$ {Number(v.valor_servico ?? v.valorServico ?? 0).toFixed(2).replace('.', ',')}</Text>
          <Text style={styles.subtitle}>Transporte: R$ {Number(v.valor_transporte ?? v.valorTransporte ?? 0).toFixed(2).replace('.', ',')}</Text>
          <Text style={[styles.subtitle, { fontWeight: '900' }]}>Total: R$ {total.toFixed(2).replace('.', ',')}</Text>
          {!!v.endereco && <Text style={styles.subtitle}>Endereço: {typeof v.endereco === 'string' ? v.endereco : (v.endereco.logradouro || '')}</Text>}
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Trampos')} style={{ alignSelf: 'flex-start' }}><Text style={styles.linkText}>Ver Meus Trampos (chat lá dentro)</Text></TouchableOpacity>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
        <View><Text style={styles.label}>Total</Text><Text style={{ fontWeight: '900', fontSize: 18, color: theme.text }}>R$ {total.toFixed(2).replace('.', ',')}</Text></View>
        <TouchableOpacity onPress={candidatar} disabled={enviando} style={[styles.buttonPrimary, { flex: 1, opacity: enviando ? 0.6 : 1 }]}>{enviando ? <ActivityIndicator color='#fff' /> : <Text style={styles.buttonPrimaryText}>Quero esse trampo</Text>}</TouchableOpacity>
      </View>
    </View>
  );
}
