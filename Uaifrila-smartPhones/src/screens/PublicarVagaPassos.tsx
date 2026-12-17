import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';

// APP — Publicar vaga em 3 passos (mesma regra do site):
// Passo 1: Categoria -> Funcao (filtrada) -> Template (filtrado, preenche titulo/descricao).
// Passo 2: Dias e turnos (lista de turnos com data, inicio e fim).
// Passo 3: Valores + revisao. So salva no final (POST /api/vagas).
export function PublicarVagaPassos({ navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const [passo, setPasso] = useState(0);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [funcoes, setFuncoes] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [funcaoId, setFuncaoId] = useState<number | null>(null);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [turnos, setTurnos] = useState<any[]>([]);
  const [turnoData, setTurnoData] = useState('');
  const [turnoInicio, setTurnoInicio] = useState('');
  const [turnoFim, setTurnoFim] = useState('');
  const [valorServico, setValorServico] = useState('75,00');
  const [valorTransporte, setValorTransporte] = useState('15,00');
  const [erro, setErro] = useState('');
  const [publicando, setPublicando] = useState(false);

  useEffect(() => {
    apiFetch('/api/categorias-funcao/com-funcoes').then((d: any) => setCategorias(d?.data || d || [])).catch((e: any) => setErro(e?.message || 'Não foi possível carregar as categorias'));
    apiFetch('/api/vaga-templates').then((d: any) => setTemplates(d?.data || d || [])).catch(() => {});
  }, []);
  const trocarCategoria = (id: number | null) => {
    setCategoriaId(id); setFuncaoId(null);
    const cat = categorias.find((c: any) => Number(c.id) === Number(id));
    setFuncoes(cat ? (cat.funcoes || []) : []);
  };
  const aplicarTemplate = (id: string) => {
    const tpl = templates.find((t: any) => String(t.id) === String(id)); if (!tpl) return;
    setTitulo(tpl.titulo || titulo); setDescricao(tpl.descricao || descricao);
  };
  const adicionarTurno = () => {
    if (!turnoData || !turnoInicio || !turnoFim) { setErro('Preencha data, início e fim do turno'); return; }
    setTurnos([...turnos, { data: turnoData, inicio: turnoInicio, fim: turnoFim }]);
    setTurnoData(''); setTurnoInicio(''); setTurnoFim(''); setErro('');
  };
  const publicar = async () => {
    if (!categoriaId) { setErro('Selecione a categoria'); return; }
    if (!funcaoId) { setErro('Selecione a função'); return; }
    if (!turnos.length) { setErro('Adicione pelo menos 1 turno'); return; }
    setPublicando(true);
    try {
      await apiFetch('/api/vagas', { method: 'POST', body: JSON.stringify({ funcao_id: funcaoId, titulo, descricao, turnos, valor_servico: Number(valorServico.replace(',', '.')), valor_transporte: Number(valorTransporte.replace(',', '.')) }) });
      Alert.alert('Vaga publicada', 'Sua vaga foi para o Mural.');
      navigation.navigate('FeedTrampos');
    } catch (e: any) { setErro(e?.message || 'Não foi possível publicar'); }
    finally { setPublicando(false); }
  };
  const templatesDaFuncao = funcaoId ? templates.filter((t: any) => Number(t.funcao_id) === Number(funcaoId)) : [];
  return (
    <View style={{ flex: 1 }}>
    <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
      <Text style={styles.title}>Publicar vaga — passo {passo + 1} de 3</Text>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
        {[0, 1, 2].map((i) => (<View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= passo ? '#FFC700' : theme.tracoInativo }} />))}
      </View>
      {!!erro && <Text style={styles.errorText}>{erro}</Text>}
      {passo === 0 && (<View>
        <Text style={styles.label}>Categoria *</Text>
        {categorias.map((c: any) => (<TouchableOpacity key={c.id} onPress={() => trocarCategoria(Number(c.id))} style={[styles.card, categoriaId === Number(c.id) ? { borderColor: '#FFC700', borderWidth: 3 } : null]}><Text style={styles.subtitle}>{c.nome}</Text></TouchableOpacity>))}
        {!!categoriaId && (<><Text style={styles.label}>Função *</Text>
          {funcoes.map((f: any) => (<TouchableOpacity key={f.id} onPress={() => setFuncaoId(Number(f.id))} style={[styles.card, funcaoId === Number(f.id) ? { borderColor: '#FFC700', borderWidth: 3 } : null]}><Text style={styles.subtitle}>{f.nome}</Text></TouchableOpacity>))}
        </>)}
        {!!funcaoId && templatesDaFuncao.length > 0 && (<><Text style={styles.label}>Template (opcional)</Text>
          {templatesDaFuncao.map((t: any) => (<TouchableOpacity key={t.id} onPress={() => aplicarTemplate(String(t.id))} style={styles.card}><Text style={styles.subtitle}>{t.nome}</Text></TouchableOpacity>))}
        </>)}
        <Text style={styles.label}>Título *</Text>
        <TextInput value={titulo} onChangeText={setTitulo} placeholder="Ex: Garçom sábado" style={styles.input} />
        <Text style={styles.label}>Descrição *</Text>
        <TextInput value={descricao} onChangeText={setDescricao} placeholder="Descreva o trabalho..." multiline numberOfLines={4} style={styles.input} />
      </View>)}
      {passo === 1 && (<View>
        <Text style={styles.label}>Turnos (mínimo 1)</Text>
        {turnos.map((t: any, i: number) => (<Text key={i} style={styles.subtitle}>{t.data} • {t.inicio}–{t.fim}</Text>))}
        <Text style={styles.label}>Data (AAAA-MM-DD)</Text><TextInput value={turnoData} onChangeText={setTurnoData} placeholder="2026-12-05" style={styles.input} />
        <Text style={styles.label}>Início (HH:MM)</Text><TextInput value={turnoInicio} onChangeText={setTurnoInicio} placeholder="18:00" style={styles.input} />
        <Text style={styles.label}>Fim (HH:MM)</Text><TextInput value={turnoFim} onChangeText={setTurnoFim} placeholder="23:00" style={styles.input} />
        <TouchableOpacity onPress={adicionarTurno} style={styles.buttonSecondary}><Text style={styles.buttonSecondaryText}>Adicionar turno</Text></TouchableOpacity>
      </View>)}
      {passo === 2 && (<View>
        <Text style={styles.label}>Valor do serviço (R$)</Text><TextInput value={valorServico} onChangeText={setValorServico} keyboardType="decimal-pad" style={styles.input} />
        <Text style={styles.label}>Valor do transporte (R$)</Text><TextInput value={valorTransporte} onChangeText={setValorTransporte} keyboardType="decimal-pad" style={styles.input} />
        <View style={styles.card}><Text style={styles.subtitle}>{titulo || '(sem título)'}</Text><Text style={styles.subtitle}>{turnos.length} turno(s) • {funcoes.find((f: any) => Number(f.id) === Number(funcaoId))?.nome || ''}</Text></View>
      </View>)}
    </ScrollView>
      {/* NOVO MODELO: navegacao dos passos em barra fixa inferior */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
        {passo > 0 && (<TouchableOpacity onPress={() => setPasso(passo - 1)} style={[styles.buttonSecondary, { flex: 1 }]}><Text style={styles.buttonSecondaryText}>Voltar</Text></TouchableOpacity>)}
        {passo < 2 && (<TouchableOpacity onPress={() => setPasso(passo + 1)} style={[styles.buttonPrimary, { flex: 1 }]}><Text style={styles.buttonPrimaryText}>Avançar</Text></TouchableOpacity>)}
        {passo === 2 && (<TouchableOpacity onPress={publicar} disabled={publicando} style={[styles.buttonPrimary, { flex: 1 }]}><Text style={styles.buttonPrimaryText}>{publicando ? 'Publicando...' : 'Publicar vaga'}</Text></TouchableOpacity>)}
      </View>
    </View>
  );
}
