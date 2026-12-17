import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../../hooks/useMostrarAoArrastar';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { ErrorBox } from '../../components/AppButton';
import { VagaService } from '../../services/VagaService';
import { apiFetch } from '../../services/api';
export { TelaMural } from './TelaMural';
function valor(v: any) { const n = Number(v); return Number.isFinite(n) ? `R$ ${n.toFixed(2).replace('.', ',')}` : ''; }
export function TelaHome({ navigation }: any) {
  const { styles, theme } = useTheme(); const insets = useSafeAreaInsets(); const { visivel, onScroll } = useMostrarAoArrastar(); const { usuario, logout } = useAuth();
  const tipo = (usuario?.tipo_chave || 'FREELA').toString().toUpperCase();
  return (<View style={{ flex: 1 }}>
    <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
      <Text style={styles.title}>Inicio</Text>
      <Text style={styles.subtitle}>Ola, {usuario?.nome || usuario?.email} — Perfil: {tipo}</Text>
      <View style={styles.cardHighlight}><Text style={styles.label}>Acao rapida</Text><Text style={styles.subtitle}>{tipo === 'CONTRATANTE' ? 'Publique uma vaga e receba candidatos.' : 'Veja o Mural e candidate-se para trampos perto de voce.'}</Text></View>
      <TouchableOpacity onPress={() => navigation.navigate('Trampos')} style={styles.card}><Text style={styles.label}>Meus Trampos</Text><Text style={styles.subtitle}>Acompanhe candidaturas e chats.</Text></TouchableOpacity>
      <TouchableOpacity onPress={async () => { await logout(); }} style={{ alignSelf: 'flex-start' }}><Text style={[styles.linkText, { color: '#E53935' }]}>Sair</Text></TouchableOpacity>
    </ScrollView>
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
      <TouchableOpacity onPress={() => navigation.navigate(tipo === 'CONTRATANTE' ? 'Publicar' : 'Mural')} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>{tipo === 'CONTRATANTE' ? 'Publicar vaga' : 'Ver Mural'}</Text></TouchableOpacity>
    </View>
  </View>);
}
export function TelaPublicar({ navigation }: any) {
  const { styles, theme } = useTheme(); const insets = useSafeAreaInsets(); const { visivel, onScroll } = useMostrarAoArrastar(); const { usuario } = useAuth();
  const [titulo, setTitulo] = useState(''); const [descricao, setDescricao] = useState('');
  const [valorServico, setValorServico] = useState(''); const [valorTransporte, setValorTransporte] = useState('0');
  const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const [funcoes, setFuncoes] = useState<any[]>([]); const [funcaoId, setFuncaoId] = useState<number | null>(null);
  useEffect(() => { (async () => { try { const d = await apiFetch('/api/funcoes'); const l = d?.data || d?.funcoes || d || []; setFuncoes(Array.isArray(l) ? l : []); if (Array.isArray(l) && l[0]?.id) setFuncaoId(Number(l[0].id)); } catch (e: any) { setErro(e.message); } })(); }, []);
  const publicar = async () => {
    if (carregando) return;
    if (!funcaoId) { setErro('Escolha a funcao da vaga'); return; }
    if (!titulo.trim()) { setErro('Titulo obrigatorio'); return; }
    if (!Number(valorServico)) { setErro('Valor do servico obrigatorio'); return; }
    setCarregando(true); setErro('');
    try {
      // Mesma API do web: POST /api/vagas. Endereco/datas/turnos completos ficam no wizard (PublicarVagaPassos);
      // aqui o minimo valido: usa endereco ativo do usuario via /api/enderecos/ativo e data de amanha.
      const end: any = await apiFetch('/api/enderecos/ativo');
      const enderecoId = end?.data?.id ?? end?.id ?? end?.endereco?.id;
      if (!enderecoId) throw new Error('Cadastre um endereco ativo no Perfil antes de publicar.');
      const amanha = new Date(Date.now() + 86400000); const fim = new Date(amanha.getTime() + 4 * 3600000);
      const iso = (d: Date) => d.toISOString().slice(0, 16);
      await VagaService.publicar({ titulo: titulo.trim(), descricao, valor_servico: Number(valorServico), valor_transporte: Number(valorTransporte) || 0, funcao_id: funcaoId, endereco_id: enderecoId, contratante_id: usuario?.id, data_inicio_local: iso(amanha), data_fim_local: iso(fim), timezone: 'America/Sao_Paulo' });
      navigation.navigate('Trampos');
    } catch (e: any) { setErro(e.message); } finally { setCarregando(false); }
  };
  return (<View style={{ flex: 1 }}>
    <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}><Text style={styles.title}>Publicar Vaga</Text><Text style={styles.subtitle}>Publicacao basica com a mesma API do web. O wizard completo (turnos/dias) esta em PublicarVagaPassos.</Text><ErrorBox msg={erro} />
      <Text style={styles.label}>Titulo *</Text><TextInput style={styles.input} value={titulo} onChangeText={setTitulo} placeholder="Ex: Garcom para evento" />
      <View style={{ height: 12 }} /><Text style={styles.label}>Descricao</Text><TextInput style={styles.input} value={descricao} onChangeText={setDescricao} placeholder="Descreva o servico" />
      <View style={{ height: 12 }} /><Text style={styles.label}>Valor servico (R$) *</Text><TextInput style={styles.input} value={valorServico} onChangeText={setValorServico} keyboardType="decimal-pad" placeholder="150" />
      <View style={{ height: 12 }} /><Text style={styles.label}>Valor transporte (R$)</Text><TextInput style={styles.input} value={valorTransporte} onChangeText={setValorTransporte} keyboardType="decimal-pad" placeholder="0" />
      <View style={{ height: 12 }} /><Text style={styles.label}>Funcao *</Text>{funcoes.map((f: any) => (<TouchableOpacity key={String(f.id)} onPress={() => setFuncaoId(Number(f.id))} style={[styles.card, { borderWidth: funcaoId === Number(f.id) ? 3 : 1, borderColor: funcaoId === Number(f.id) ? '#FFC700' : theme.border }]}><Text style={styles.subtitle}>{f.nome || f.titulo || f.funcao}</Text></TouchableOpacity>))}
    </ScrollView>
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
      <TouchableOpacity onPress={publicar} disabled={carregando} style={[styles.buttonPrimary, carregando ? { opacity: 0.6 } : null]}><Text style={styles.buttonPrimaryText}>{carregando ? 'Publicando...' : 'Publicar'}</Text></TouchableOpacity>
    </View>
  </View>);
}
export function TelaTrampos({ navigation }: any) {
  const { styles, theme } = useTheme(); const [lista, setLista] = useState<any[]>([]); const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const carregar = async () => { setCarregando(true); setErro(''); try { const r = await VagaService.minhas(); setLista(Array.isArray(r) ? r : []); } catch (e: any) { setErro(e.message); } finally { setCarregando(false); } };
  useEffect(() => { carregar(); }, []);
  return (<View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}><Text style={styles.title}>Meus Trampos</Text><ErrorBox msg={erro} />
      <TouchableOpacity onPress={carregar} style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Text style={styles.linkText}>{carregando ? 'Carregando...' : 'Recarregar'}</Text></TouchableOpacity>
      {lista.length === 0 ? <Text style={styles.subtitle}>Nenhum trampo. Publique uma vaga ou candidate-se no Mural.</Text> : lista.map((v: any, i: number) => (
        <TouchableOpacity key={String(v.id ?? i)} onPress={() => navigation.navigate('DetalheVaga', { vaga: v })} style={styles.card}>
          <Text style={styles.label}>{v.funcao || v.titulo || 'Vaga'}</Text><Text style={[styles.title, { fontSize: 16 }]} numberOfLines={1}>{v.titulo || v.descricao || ''}</Text><Text style={styles.subtitle}>Status: {v.status_chave || v.status || ''}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
            <Text style={{ fontWeight: '900', fontSize: 15, color: theme.text }}>{valor(v.valor_servico ?? v.valor_total)}</Text>
            <Text style={{ fontWeight: '900', fontSize: 16, color: '#FFC700' }}>›</Text>
          </View>
        </TouchableOpacity>))}
      <TouchableOpacity onPress={() => navigation.navigate('ChatTrampo')} style={{ alignSelf: 'flex-start', marginTop: 8 }}><Text style={styles.linkText}>Abrir Chat</Text></TouchableOpacity>
    </ScrollView>
  </View>);
}
