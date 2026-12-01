import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { VagaService } from '../../services/VagaService';
import { apiFetch } from '../../services/api';
export { TelaMural } from './TelaMural';
export function TelaHome({ navigation }: any) {
  const { styles } = useTheme(); const { usuario, logout } = useAuth();
  const tipo = (usuario?.tipo_chave || 'FREELA').toString().toUpperCase();
  return (<ScrollView contentContainerStyle={styles.scroll}>
    <Text style={styles.title}>Inicio</Text>
    <Text style={styles.subtitle}>Ola, {usuario?.nome || usuario?.email} - Perfil: {tipo}</Text>
    <View style={styles.cardHighlight}><Text style={styles.label}>Acao rapida</Text><Text style={styles.subtitle}>{tipo === 'CONTRATANTE' ? 'Publique uma vaga e receba candidatos.' : 'Veja o Mural e candidate-se para trampos perto de voce.'}</Text></View>
    <AppButton title={tipo === 'CONTRATANTE' ? 'Publicar vaga' : 'Ver Mural'} onPress={() => navigation.navigate(tipo === 'CONTRATANTE' ? 'Publicar' : 'Mural')} />
    <View style={{ height: 12 }} /><AppButton title='Meus Trampos' variant='secondary' onPress={() => navigation.navigate('Trampos')} />
    <View style={{ height: 12 }} /><AppButton title='Sair' variant='secondary' onPress={async () => { await logout(); }} />
  </ScrollView>);
}
export function TelaPublicar({ navigation }: any) {
  const { styles } = useTheme(); const { usuario } = useAuth();
  const [titulo, setTitulo] = useState(''); const [descricao, setDescricao] = useState('');
  const [valorServico, setValorServico] = useState(''); const [valorTransporte, setValorTransporte] = useState('0');
  const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const [funcoes, setFuncoes] = useState<any[]>([]); const [funcaoId, setFuncaoId] = useState<number | null>(null);
  useEffect(() => { (async () => { try { const d = await apiFetch('/api/funcoes'); const l = d?.data || d?.funcoes || d || []; setFuncoes(Array.isArray(l) ? l : []); if (Array.isArray(l) && l[0]?.id) setFuncaoId(Number(l[0].id)); } catch (e: any) { setErro(e.message); } })(); }, []);
  const publicar = async () => {
    if (!funcaoId) { setErro('Escolha a funcao da vaga'); return; }
    if (!titulo.trim()) { setErro('Titulo obrigatorio'); return; }
    if (!Number(valorServico)) { setErro('Valor do servico obrigatorio'); return; }
    setCarregando(true); setErro('');
    try {
      // Mesma API do web: POST /api/vagas. Endereco/datas/turnos completos ficam na etapa web;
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
  return (<ScrollView contentContainerStyle={styles.scroll}><Text style={styles.title}>Publicar Vaga</Text><Text style={styles.subtitle}>Publicacao basica com a mesma API do web. O wizard completo (turnos/dias) continua no web.</Text><ErrorBox msg={erro} />
    <Text style={styles.label}>Titulo *</Text><TextInput style={styles.input} value={titulo} onChangeText={setTitulo} placeholder="Ex: Garcom para evento" />
    <View style={{ height: 12 }} /><Text style={styles.label}>Descricao</Text><TextInput style={styles.input} value={descricao} onChangeText={setDescricao} placeholder="Descreva o servico" />
    <View style={{ height: 12 }} /><Text style={styles.label}>Valor servico (R$) *</Text><TextInput style={styles.input} value={valorServico} onChangeText={setValorServico} keyboardType="decimal-pad" placeholder="150" />
    <View style={{ height: 12 }} /><Text style={styles.label}>Valor transporte (R$)</Text><TextInput style={styles.input} value={valorTransporte} onChangeText={setValorTransporte} keyboardType="decimal-pad" placeholder="0" />
    <View style={{ height: 12 }} /><Text style={styles.label}>Funcao *</Text>{funcoes.map((f: any) => (<TouchableOpacity key={String(f.id)} onPress={() => setFuncaoId(Number(f.id))} style={[styles.card, { borderWidth: funcaoId === Number(f.id) ? 4 : 2 }]}><Text style={styles.subtitle}>{f.nome || f.titulo || f.funcao}</Text></TouchableOpacity>))}
    <View style={{ height: 16 }} /><AppButton title="Publicar" onPress={publicar} loading={carregando} /></ScrollView>);
}
export function TelaTrampos() {
  const { styles } = useTheme(); const [lista, setLista] = useState<any[]>([]); const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const carregar = async () => { setCarregando(true); setErro(''); try { const r = await VagaService.minhas(); setLista(Array.isArray(r) ? r : []); } catch (e: any) { setErro(e.message); } finally { setCarregando(false); } };
  useEffect(() => { carregar(); }, []);
  return (<ScrollView contentContainerStyle={styles.scroll}><Text style={styles.title}>Meus Trampos</Text><ErrorBox msg={erro} /><AppButton title="Recarregar" onPress={carregar} loading={carregando} /><View style={{ height: 12 }} />
    {lista.length === 0 ? <Text style={styles.subtitle}>Nenhum trampo. Publique uma vaga ou candidate-se no Mural.</Text> : lista.map((v: any, i: number) => (<View key={String(v.id ?? i)} style={styles.card}><Text style={styles.label}>{v.funcao || v.titulo || 'Vaga'}</Text><Text style={styles.subtitle}>{v.titulo || v.descricao || ''}</Text><Text style={styles.subtitle}>Status: {v.status_chave || v.status || ''}</Text></View>))}</ScrollView>);
}
