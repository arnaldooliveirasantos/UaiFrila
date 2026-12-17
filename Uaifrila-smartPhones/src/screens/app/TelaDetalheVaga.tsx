import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../../hooks/useMostrarAoArrastar';
import { useTheme } from '../../context/ThemeContext';
import { ErrorBox } from '../../components/AppButton';
import { VagaService } from '../../services/VagaService';
// Detalhe NOVO MODELO: conteudo rola com espaco livre embaixo; CTA em
// barra fixa inferior (preco total + Candidatar-se). Voltar vira link.
export function TelaDetalheVaga({ route, navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar(); const vaga = route?.params?.vaga ?? {};
  const [erro, setErro] = useState(''); const [ok, setOk] = useState(''); const [carregando, setCarregando] = useState(false);
  const total = Number(vaga.valor_servico ?? vaga.valor_total ?? 0) + Number(vaga.valor_transporte ?? 0);
  const candidatar = async () => { if (carregando) return; setCarregando(true); setErro(''); setOk(''); try { await VagaService.candidatar(Number(vaga.id)); setOk('Candidatura enviada. Acompanhe em Meus Trampos.'); } catch (e: any) { setErro(e.message); } finally { setCarregando(false); } };
  return (<View style={{ flex: 1 }}>
    <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Text style={styles.linkText}>‹ Voltar</Text></TouchableOpacity>
      <Text style={styles.title}>{vaga.titulo || vaga.funcao || 'Vaga'}</Text>
      <Text style={styles.subtitle}>{vaga.descricao || ''}</Text>
      {!!vaga.cidade_nome && <Text style={styles.subtitle}>{vaga.cidade_nome}{vaga.estado_sigla ? ` - ${vaga.estado_sigla}` : ''}</Text>}
      <View style={styles.card}>
        <Text style={styles.label}>Valores</Text>
        {!!(vaga.valor_servico ?? vaga.valor_total) && <Text style={styles.subtitle}>Servico: R$ {Number(vaga.valor_servico ?? vaga.valor_total).toFixed(2).replace('.', ',')}</Text>}
        {!!vaga.valor_transporte && <Text style={styles.subtitle}>Transporte: R$ {Number(vaga.valor_transporte).toFixed(2).replace('.', ',')}</Text>}
        <Text style={[styles.subtitle, { fontWeight: '900' }]}>Total: R$ {total.toFixed(2).replace('.', ',')}</Text>
      </View>
      {!!(vaga.turnos?.length) && (<View style={styles.card}><Text style={styles.label}>Turnos</Text>{vaga.turnos.map((t: any, i: number) => (<Text key={i} style={styles.subtitle}>{t.data || t.dia || ''} • {t.inicio || t.hora_inicio || ''}–{t.fim || t.hora_fim || ''}</Text>))}</View>)}
      <ErrorBox msg={erro} />{!!ok && <Text style={styles.subtitle}>{ok}</Text>}
    </ScrollView>
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
      <View><Text style={styles.label}>Total</Text><Text style={{ fontWeight: '900', fontSize: 18, color: theme.text }}>R$ {total.toFixed(2).replace('.', ',')}</Text></View>
      <TouchableOpacity onPress={candidatar} disabled={carregando} style={[styles.buttonPrimary, { flex: 1, opacity: carregando ? 0.6 : 1 }]}>{carregando ? <ActivityIndicator color='#fff' /> : <Text style={styles.buttonPrimaryText}>Candidatar-se</Text>}</TouchableOpacity>
    </View>
  </View>);
}
