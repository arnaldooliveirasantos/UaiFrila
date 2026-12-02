import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';

// APP — Carteira / pagamento.
// Saldo da API (GET /api/ganhos) e extrato (GET /api/transacoes).
// Sem valores fixos: sem ganho, o saldo vem zerado da API.
export function Carteira({ navigation }: any) {
  const { styles } = useTheme();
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
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Carteira</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Saldo disponível</Text>
        <Text style={styles.title}>R$ {saldo.toFixed(2).replace('.', ',')}</Text>
        <Text style={styles.subtitle}>Pix economiza 5% de taxa. Cartão: o freela recebe na hora.</Text>
      </View>
      <TouchableOpacity onPress={carregar} style={styles.buttonSecondary}><Text style={styles.buttonSecondaryText}>Atualizar</Text></TouchableOpacity>
      <Text style={[styles.label, { marginTop: 16 }]}>Extrato</Text>
      {!transacoes.length && <Text style={styles.subtitle}>Nenhuma transação ainda.</Text>}
      {transacoes.map((t: any) => (<View key={t.id} style={styles.card}><Text style={styles.subtitle}>{t.descricao || t.tipo || ('Transação #' + t.id)}</Text><Text style={styles.subtitle}>R$ {Number(t.valor ?? 0).toFixed(2).replace('.', ',')} • {t.status || ''}</Text></View>))}
      <View style={{ height: 12 }} />
      <TouchableOpacity onPress={() => navigation.navigate('DadosPix')} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>Meus dados Pix</Text></TouchableOpacity>
    </ScrollView>
  );
}
