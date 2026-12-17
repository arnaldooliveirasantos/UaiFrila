import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { apiFetch, formatarReais } from '../../services/api';

const STATUS = [
  { chave: 'TODOS', rotulo: 'Todos' },
  { chave: 'FINALIZADO', rotulo: 'Finalizado' },
  { chave: 'CONCLUIDO', rotulo: 'Concluído' },
  { chave: 'EM_ANDAMENTO', rotulo: 'Em andamento' },
];
const FILTROS_VAZIOS = { data_inicio: '', data_fim: '', status: 'TODOS', contratante_id: '', funcao: '', busca: '' };

function formatarData(valor: any): string {
  if (!valor) return '—';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? String(valor) : data.toLocaleDateString('pt-BR');
}

export function TelaGanhos({ navigation }: any) {
  const { styles, palette } = useTheme();
  const [ganhos, setGanhos] = useState<any[]>([]);
  const [resumo, setResumo] = useState<any>(null);
  const [comissao, setComissao] = useState<number | null>(null);
  const [filtros, setFiltros] = useState({ ...FILTROS_VAZIOS });
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async (valores = filtros, refresh = false) => {
    if (refresh) setAtualizando(true); else setCarregando(true);
    setErro('');
    try {
      const qs = new URLSearchParams();
      Object.entries(valores).forEach(([chave, valor]) => { if (valor) qs.set(chave, String(valor)); });
      const resposta = await apiFetch(`/api/ganhos/meus?${qs.toString()}`);
      if (!Array.isArray(resposta?.ganhos) || !resposta?.resumo || !Number.isFinite(Number(resposta?.comissao_percentual))) {
        throw new Error('API de ganhos retornou dados incompletos');
      }
      setGanhos(resposta.ganhos);
      setResumo(resposta.resumo);
      setComissao(Number(resposta.comissao_percentual));
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível carregar os ganhos');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [filtros]);

  useEffect(() => { carregar(FILTROS_VAZIOS); }, []); // carga inicial; filtros só ao tocar em Filtrar

  const limpar = () => {
    setFiltros({ ...FILTROS_VAZIOS });
    carregar(FILTROS_VAZIOS);
  };

  return (
    <TelaBase titulo="Meus Ganhos" subtitulo={comissao === null ? 'Comissão —' : `Comissão ${comissao}%`} navigation={navigation} voltar atualizando={atualizando} onAtualizar={() => carregar(filtros, true)}>
      <ErrorBox msg={erro} />
      {resumo ? (
        <View style={styles.card}>
          <Text style={styles.caption}>Total líquido</Text>
          <Text style={[styles.title, { fontSize: 28 }]}>{formatarReais(resumo.total_liquido)}</Text>
          <View style={[styles.linha, { flexWrap: 'wrap', alignItems: 'flex-start' }]}>
            <View style={{ minWidth: 130, flex: 1 }}>
              <Text style={styles.caption}>Total bruto</Text>
              <Text style={[styles.body, { fontWeight: '900' }]}>{formatarReais(resumo.total_bruto)}</Text>
            </View>
            <View style={{ minWidth: 130, flex: 1 }}>
              <Text style={styles.caption}>Comissão ({comissao === null ? '—' : `${comissao}%`})</Text>
              <Text style={[styles.body, { fontWeight: '900' }]}>- {formatarReais(resumo.total_comissao)}</Text>
            </View>
            <View style={{ minWidth: 130, flex: 1 }}>
              <Text style={styles.caption}>Trampos / Horas</Text>
              <Text style={[styles.body, { fontWeight: '900' }]}>{resumo.total_trampos} · {resumo.total_horas}h</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={[styles.body, { fontWeight: '900', marginBottom: 12 }]}>Filtros</Text>
        <Text style={styles.label}>De (AAAA-MM-DD)</Text>
        <TextInput style={styles.input} value={filtros.data_inicio} onChangeText={(valor) => setFiltros({ ...filtros, data_inicio: valor })} placeholder="2026-01-01" placeholderTextColor={palette.placeholder} keyboardType="numbers-and-punctuation" />
        <Text style={styles.label}>Até (AAAA-MM-DD)</Text>
        <TextInput style={styles.input} value={filtros.data_fim} onChangeText={(valor) => setFiltros({ ...filtros, data_fim: valor })} placeholder="2026-12-31" placeholderTextColor={palette.placeholder} keyboardType="numbers-and-punctuation" />
        <Text style={styles.label}>Status</Text>
        <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
          {STATUS.map((item) => (
            <TouchableOpacity key={item.chave} onPress={() => setFiltros({ ...filtros, status: item.chave })} style={filtros.status === item.chave ? styles.chipAtivo : styles.chip} accessibilityRole="button">
              <Text style={filtros.status === item.chave ? styles.chipTextAtivo : styles.chipText}>{item.rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Função</Text>
        <TextInput style={styles.input} value={filtros.funcao} onChangeText={(valor) => setFiltros({ ...filtros, funcao: valor })} placeholder="Garçom, Cozinheiro..." placeholderTextColor={palette.placeholder} />
        <Text style={styles.label}>Contratante ID</Text>
        <TextInput style={styles.input} value={filtros.contratante_id} onChangeText={(valor) => setFiltros({ ...filtros, contratante_id: valor.replace(/\D/g, '') })} placeholder="ID" placeholderTextColor={palette.placeholder} keyboardType="numeric" />
        <Text style={styles.label}>Busca</Text>
        <TextInput style={styles.input} value={filtros.busca} onChangeText={(valor) => setFiltros({ ...filtros, busca: valor })} placeholder="Título ou descrição" placeholderTextColor={palette.placeholder} />
        <View style={{ gap: 10 }}>
          <AppButton title="Filtrar" loading={carregando} onPress={() => carregar()} />
          <AppButton title="Limpar" variant="secondary" onPress={limpar} />
        </View>
      </View>

      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando ganhos...</Text>
        </View>
      ) : ganhos.length === 0 && !erro ? (
        <View style={styles.card}><Text style={styles.body}>Nenhum trampo encontrado para esses filtros.</Text></View>
      ) : ganhos.map((ganho: any) => (
        <View key={String(ganho.id)} style={styles.cardSmall}>
          <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.body, { fontWeight: '900' }]}>#{ganho.vaga_id || ganho.id} {ganho.vaga_titulo || ''}</Text>
              <Text style={styles.caption}>{ganho.funcao || ''}{ganho.cidade_nome ? ` · ${ganho.cidade_nome}` : ''}</Text>
            </View>
            <View style={styles.badge}><Text style={styles.badgeText}>{ganho.status}</Text></View>
          </View>
          <Text style={[styles.bodySmall, { marginTop: 10 }]}>Contratante: {ganho.contratante_nome || `#${ganho.contratante_id || ''}`}</Text>
          <Text style={styles.bodySmall}>Data: {formatarData(ganho.data_fim || ganho.data_inicio || ganho.criado_em)}</Text>
          <View style={[styles.linha, { flexWrap: 'wrap', marginTop: 10 }]}>
            <Text style={styles.bodySmall}>Bruto {formatarReais(ganho.valor_bruto)}</Text>
            <Text style={styles.bodySmall}>Comissão - {formatarReais(ganho.comissao)}</Text>
            <Text style={[styles.body, { fontWeight: '900' }]}>Líquido {formatarReais(ganho.valor_liquido)}</Text>
          </View>
        </View>
      ))}
    </TelaBase>
  );
}

export default TelaGanhos;
