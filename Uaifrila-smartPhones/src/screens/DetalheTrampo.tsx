import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';

// APP — Detalhe do trampo. Recebe a vaga por navigation (route.params.vaga).
// Botao Candidatar chama POST /api/candidaturas { vaga_id }.
// Chat so abre depois do aceite (a conversa e por trampo) — o botao
// leva para Meus Trampos, de onde o chat abre.
export function DetalheTrampo({ route, navigation }: any) {
  const { styles } = useTheme();
  const v = route?.params?.vaga || {};
  const [enviando, setEnviando] = useState(false);
  const candidatar = async () => {
    setEnviando(true);
    try { await apiFetch('/api/candidaturas', { method: 'POST', body: JSON.stringify({ vaga_id: v.id }) }); Alert.alert('Candidatura enviada', 'Acompanhe em Meus Trampos.'); }
    catch (e: any) { Alert.alert('Não foi possível candidatar', e?.message || 'Tente novamente'); }
    finally { setEnviando(false); }
  };
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>{v.titulo || v.funcao || ('Vaga #' + v.id)}</Text>
      {!!v.descricao && <Text style={styles.subtitle}>{v.descricao}</Text>}
      <View style={styles.card}>
        <Text style={styles.subtitle}>Função: {v.funcao_nome || v.funcao || '-'}</Text>
        <Text style={styles.subtitle}>Valor do serviço: R$ {Number(v.valor_servico ?? v.valorServico ?? 0).toFixed(2).replace('.', ',')}</Text>
        <Text style={styles.subtitle}>Transporte: R$ {Number(v.valor_transporte ?? v.valorTransporte ?? 0).toFixed(2).replace('.', ',')}</Text>
        {!!v.endereco && <Text style={styles.subtitle}>Endereço: {typeof v.endereco === 'string' ? v.endereco : (v.endereco.logradouro || '')}</Text>}
      </View>
      <TouchableOpacity onPress={candidatar} disabled={enviando} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>{enviando ? 'Enviando...' : 'Quero esse trampo'}</Text></TouchableOpacity>
      <View style={{ height: 12 }} />
      <TouchableOpacity onPress={() => navigation.navigate('MeusTrampos')} style={styles.buttonSecondary}><Text style={styles.buttonSecondaryText}>Ver Meus Trampos (chat lá dentro)</Text></TouchableOpacity>
    </ScrollView>
  );
}
