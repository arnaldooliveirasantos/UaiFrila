import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiDelete, apiFetch, apiPost, listaDaApi } from '../../services/api';

const FAIXAS = [
  { label: 'Menos de 1 ano', meses: 6 },
  { label: '1 a 2 anos', meses: 18 },
  { label: '3 a 5 anos', meses: 48 },
  { label: 'Mais de 5 anos', meses: 72 },
];

function normalizarCatalogo(lista: any[]): any[] {
  if (lista.length && Array.isArray(lista[0]?.funcoes)) {
    const linhas: any[] = [];
    for (const categoria of lista) {
      if (!Array.isArray(categoria.funcoes)) throw new Error('Catálogo de funções fora do formato esperado');
      for (const funcao of categoria.funcoes) {
        linhas.push({ categoria_nome: categoria.nome || categoria.categoria_nome, categoria_id: categoria.id, funcao_id: funcao.id, funcao_nome: funcao.nome });
      }
    }
    return linhas;
  }
  return lista;
}

export function TelaMinhasFuncoes({ navigation }: any) {
  const { styles, palette } = useTheme();
  const [linhas, setLinhas] = useState<any[]>([]);
  const [minhas, setMinhas] = useState<any[]>([]);
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [removendoId, setRemovendoId] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');

  const carregar = useCallback(async (refresh = false) => {
    if (refresh) setAtualizando(true); else setCarregando(true);
    setErro('');
    try {
      const [catalogo, minhasResposta] = await Promise.all([
        apiFetch('/api/categorias-funcao/com-funcoes'),
        apiFetch('/api/minhas-funcoes'),
      ]);
      setLinhas(normalizarCatalogo(listaDaApi(catalogo, 'Categorias de função')));
      setMinhas(listaDaApi(minhasResposta, 'Minhas funções'));
    } catch (e: any) {
      setErro(e?.message || 'Erro ao carregar funções');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const categorias = useMemo(
    () => ['Todas', ...Array.from(new Set(linhas.map((linha) => linha.categoria_nome).filter(Boolean)))],
    [linhas],
  );
  const funcoesFiltradas = useMemo(() => {
    const mapa = new Map<number, any>();
    linhas.forEach((linha) => {
      const id = Number(linha.funcao_id);
      if (id && !mapa.has(id)) mapa.set(id, { id, nome: linha.funcao_nome, categoria: linha.categoria_nome });
    });
    return Array.from(mapa.values()).filter((funcao) =>
      (categoriaFiltro === 'Todas' || funcao.categoria === categoriaFiltro)
      && String(funcao.nome || '').toLowerCase().includes(busca.toLowerCase()));
  }, [linhas, categoriaFiltro, busca]);

  const minha = (funcaoId: number) => minhas.find((item) => Number(item.funcao_id) === funcaoId);
  const alterar = (funcaoId: number, campo: string, valor: any) => {
    setOk('');
    setMinhas((atuais) => {
      const existente = atuais.find((item) => Number(item.funcao_id) === funcaoId);
      if (existente) return atuais.map((item) => Number(item.funcao_id) === funcaoId ? { ...item, [campo]: valor, _alterada: true } : item);
      return [...atuais, { funcao_id: funcaoId, tempo_experiencia_meses: 6, onde_trabalhou: '', ainda_trabalha: true, [campo]: valor, _nova: true }];
    });
  };

  const remover = async (funcaoId: number) => {
    const atual = minha(funcaoId);
    if (atual?._nova) {
      setMinhas((atuais) => atuais.filter((item) => Number(item.funcao_id) !== funcaoId));
      return;
    }
    setRemovendoId(funcaoId);
    setErro('');
    setOk('');
    try {
      await apiDelete(`/api/minhas-funcoes/${funcaoId}`);
      setMinhas((atuais) => atuais.filter((item) => Number(item.funcao_id) !== funcaoId));
      setOk('Função removida.');
    } catch (e: any) {
      setErro(e?.message || 'Erro ao remover função');
    } finally {
      setRemovendoId(null);
    }
  };

  const salvarTodas = async () => {
    setSalvando(true);
    setErro('');
    setOk('');
    try {
      for (const item of minhas.filter((funcao) => funcao._alterada || funcao._nova)) {
        await apiPost('/api/minhas-funcoes', {
          funcao_id: item.funcao_id,
          tempo_experiencia_meses: item.tempo_experiencia_meses,
          onde_trabalhou: item.onde_trabalhou,
          ainda_trabalha: item.ainda_trabalha,
        });
      }
      await carregar();
      setOk('Minhas funções salvas.');
    } catch (e: any) {
      setErro(e?.message || 'Erro ao salvar funções');
    } finally {
      setSalvando(false);
    }
  };

  const comprovadas = minhas.filter((item) => Number(item.trampos_comprovados || 0) > 0);
  const temAlteracao = minhas.some((item) => item._alterada || item._nova);

  return (
    <TelaBase titulo="Minhas funções" subtitulo="Conte onde você já trabalhou. O contratante vê isso na hora de te escolher." navigation={navigation} voltar atualizando={atualizando} onAtualizar={() => carregar(true)}>
      <ErrorBox msg={erro} />
      <SuccessBox msg={ok} />
      <TextInput
        style={styles.input}
        value={busca}
        onChangeText={setBusca}
        placeholder="Buscar função... ex: Garçom"
        placeholderTextColor={palette.placeholder}
        accessibilityLabel="Buscar função"
      />
      <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
        {categorias.map((categoria) => (
          <TouchableOpacity key={categoria} onPress={() => setCategoriaFiltro(categoria)} style={categoriaFiltro === categoria ? styles.chipAtivo : styles.chip} accessibilityRole="button">
            <Text style={categoriaFiltro === categoria ? styles.chipTextAtivo : styles.chipText}>{categoria}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {comprovadas.length > 0 ? (
        <View style={styles.cardSmall}>
          <View style={styles.linha}>
            <Icone nome="check-circle" tamanho={22} cor={palette.success} />
            <Text style={[styles.body, { flex: 1, fontWeight: '900' }]}>Comprovadas no app (automático, não editável)</Text>
          </View>
          {comprovadas.map((item) => (
            <Text key={String(item.funcao_id)} style={[styles.bodySmall, { marginTop: 8 }]}>
              {item.funcao_nome} — {item.trampos_comprovados} trampos concluídos, média {item.media_avaliacao_funcao ? Number(item.media_avaliacao_funcao).toFixed(1) : '—'} na função
            </Text>
          ))}
        </View>
      ) : null}
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando suas funções...</Text>
        </View>
      ) : funcoesFiltradas.length === 0 && !erro ? (
        <View style={styles.card}>
          <Text style={styles.body}>Nenhuma função encontrada{busca ? ` para "${busca}"` : ''}. {linhas.length === 0 ? 'O catálogo de funções está vazio.' : 'Tente limpar a busca ou trocar a categoria.'}</Text>
        </View>
      ) : funcoesFiltradas.map((funcao) => {
        const atual = minha(funcao.id);
        const selecionada = !!atual;
        return (
          <View key={String(funcao.id)} style={styles.cardSmall}>
            <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.body, { fontWeight: '900' }]}>{funcao.nome}</Text>
                {!!funcao.categoria && <Text style={styles.caption}>{funcao.categoria}</Text>}
              </View>
              <View style={[styles.linha, { gap: 8 }]}>
                <Text style={styles.bodySmall}>Já trabalhei</Text>
                <Switch
                  value={selecionada}
                  disabled={removendoId === funcao.id}
                  onValueChange={(valor) => valor ? alterar(funcao.id, 'tempo_experiencia_meses', 6) : remover(funcao.id)}
                  accessibilityLabel={`Já trabalhei como ${funcao.nome}`}
                />
              </View>
            </View>
            {selecionada ? (
              <View style={{ marginTop: 14 }}>
                <Text style={styles.label}>Tempo de experiência</Text>
                <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
                  {FAIXAS.map((faixa) => (
                    <TouchableOpacity key={faixa.meses} onPress={() => alterar(funcao.id, 'tempo_experiencia_meses', faixa.meses)} style={Number(atual.tempo_experiencia_meses) === faixa.meses ? styles.chipAtivo : styles.chip} accessibilityRole="button">
                      <Text style={Number(atual.tempo_experiencia_meses) === faixa.meses ? styles.chipTextAtivo : styles.chipText}>{faixa.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>Onde trabalhou</Text>
                <TextInput
                  style={styles.input}
                  value={atual.onde_trabalhou || ''}
                  onChangeText={(valor) => alterar(funcao.id, 'onde_trabalhou', valor)}
                  placeholder="Ex: Buffet X, Restaurante Y"
                  placeholderTextColor={palette.placeholder}
                />
                <View style={[styles.linha, { justifyContent: 'space-between' }]}>
                  <Text style={[styles.bodySmall, { flex: 1 }]}>Ainda trabalho com isso</Text>
                  <Switch value={!!atual.ainda_trabalha} onValueChange={(valor) => alterar(funcao.id, 'ainda_trabalha', valor)} accessibilityLabel="Ainda trabalho com isso" />
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
      {temAlteracao ? <AppButton title="Salvar minhas funções" loading={salvando} onPress={salvarTodas} /> : null}
      {!carregando && erro ? <AppButton title="Tentar de novo" onPress={() => carregar()} /> : null}
    </TelaBase>
  );
}

export default TelaMinhasFuncoes;
