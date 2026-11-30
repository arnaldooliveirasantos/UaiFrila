import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, FlatList, TextInput } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { VagaService } from '../../services/VagaService';
import { useFiltroMural } from '../../hooks/useFiltroMural';
function valor(v: any) { const n = Number(v); return Number.isFinite(n) ? `R$ ${n.toFixed(2).replace('.', ',')}` : ''; }
export function TelaMural({ navigation }: any) {
  const { styles } = useTheme();
  const [lista, setLista] = useState<any[]>([]); const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const { filtro, salvar } = useFiltroMural();
  const carregar = async () => { setCarregando(true); setErro(''); try { const r = await VagaService.mural(filtro); setLista(r.lista); } catch (e: any) { setErro(e.message); } finally { setCarregando(false); } };
  useEffect(() => { carregar(); }, [filtro]);
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Mural</Text>
      <ErrorBox msg={erro} />
      <Text style={styles.label}>Filtro salvo</Text>
      <TextInput style={styles.input} value={filtro.q || ''} onChangeText={(v) => salvar({ ...filtro, q: v })} placeholder='Buscar por funcao ou cidade' accessibilityLabel='Filtrar mural' />
      <View style={{ height: 12 }} />
      <AppButton title='Recarregar' onPress={carregar} loading={carregando} />
      <View style={{ height: 12 }} />
      {lista.length === 0
        ? <Text style={styles.subtitle}>Nenhuma vaga. A API nao retornou dados - sem dados inventados.</Text>
        : <FlatList scrollEnabled={false} data={lista} keyExtractor={(item, i) => String(item.id ?? i)}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={styles.label}>{item.funcao_nome || item.funcao || item.titulo || 'Vaga'}</Text>
                <Text style={[styles.title, { fontSize: 16 }]}>{item.titulo || item.descricao || ''}</Text>
                {!!item.cidade_nome && <Text style={styles.subtitle}>{item.cidade_nome}{item.estado_sigla ? ` - ${item.estado_sigla}` : ''}</Text>}
                {!!(item.valor_servico ?? item.valor_total) && <Text style={styles.subtitle}>Servico: {valor(item.valor_servico ?? item.valor_total)}</Text>}
                {!!item.valor_transporte && <Text style={styles.subtitle}>Transporte: {valor(item.valor_transporte)}</Text>}
                <View style={{ height: 8 }} />
                <AppButton title='Ver detalhes' variant='secondary' onPress={() => navigation?.navigate?.('DetalheVaga', { vaga: item })} />
              </View>)} />}
    </ScrollView>
  );
}
