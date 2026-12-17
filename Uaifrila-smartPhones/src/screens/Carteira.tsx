import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';
// APP — Carteira / pagamento.
// Saldo da API (GET /api/ganhos) e extrato (GET /api/transacoes).
// Sem valores fixos: sem ganho, o saldo vem zerado da API.
// NOVO MODELO: extrato compacto; "Meus dados Pix" na barra inferior fixa.
// (Saque ainda nao tem endpoint no app — usa os dados Pix cadastrados.)
export function Carteira({ navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const [ganhos, setGanhos] = useState<any>(null);
  const [transacoes, setTransacoes] = useState<any[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const carregar = () => {
    setCarregando(true);
    Promise.all([
      apiFetch('/api/ganhos').then((d: any) => setGanhos(d?.data || d || {})).catch(() => setGanhos({})),
      apiFetch('/api/transacoes').then((d: any) => setTransacoes(d?.data || d || [])).catch(() => setTransacoes([])),
    ]).catch((e: any) => setErro(e?.message || 'Não foi possível carregar a carteira'))
      .finally(() => setCarregando(false));
  };
  useEffect(() => { carregar(); }, []);
  if (carregando) return (<View style={styles.scroll}><ActivityIndicator /></View>);
  if (erro) return (<View style={styles.scroll}><Text style={styles.errorText}>{erro}</Text></View>);
  const saldo = Number(ganhos?.saldo ?? ganhos?.saldo_disponivel ?? ganhos?.total ?? 0);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
        <Text style={styles.title}>Carteira</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Saldo disponível</Text>
          <Text style={styles.title}>R$ {saldo.toFixed(2).replace('.', ',')}</Text>
          <Text style={styles.subtitle}>Pix economiza 5% de taxa. Cartão: o freela recebe na hora.</Text>
        </View>
        <TouchableOpacity onPress={carregar} style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Text style={styles.linkText}>Atualizar</Text></TouchableOpacity>
        <Text style={styles.label}>Extrato</Text>
        {!transacoes.length && <Text style={styles.subtitle}>Nenhuma transação ainda.</Text>}
        {transacoes.map((t: any) => (<View key={t.id} style={[styles.card, { flexDirection: 'row', justifyContent: 'space-between' }]}><Text style={styles.subtitle} numberOfLines={1}>{t.descricao || t.tipo || ('Transação #' + t.id)}</Text><Text style={{ fontWeight: '900', color: theme.text }}>R$ {Number(t.valor ?? 0).toFixed(2).replace('.', ',')} • {t.status || ''}</Text></View>))}
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
        <TouchableOpacity onPress={() => navigation.navigate('DadosPix')} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>Meus dados Pix</Text></TouchableOpacity>
      </View>
    </View>
  );
}
