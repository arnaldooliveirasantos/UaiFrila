// Mural de vagas — mesma API do PainelMural web (GET /api/vagas/abertas).
// Busca e ordenação no aparelho, sobre as vagas carregadas. Vaga já
// candidatada sai do mural (regra do web); a própria continua visível.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { tipoDoUsuario, useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiFetch, formatarReais } from '../../services/api';
import { VagaService, cidadeVaga, dataCurta, valorVaga } from '../../services/VagaService';

type Ordem = 'recentes' | 'maior' | 'menor';
const ORDENS: { k: Ordem; label: string }[] = [
  { k: 'recentes', label: 'Recentes' },
  { k: 'maior', label: 'Maior valor' },
  { k: 'menor', label: 'Menor valor' },
];

export function TelaMural({ navigation }: any) {
  const { styles, palette } = useTheme();
  const { usuario } = useAuth();
  const tipo = tipoDoUsuario(usuario);
  const [vagas, setVagas] = useState<any[]>([]);
  const [erro, setErro] = useState('');
  const [erroSino, setErroSino] = useState('');
  const [naoLidas, setNaoLidas] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState<Ordem>('recentes');

  const carregar = useCallback(async () => {
    setCarregando(true); setErro('');
    try {
      const { lista } = await VagaService.mural();
      const ehMinha = (v: any) => !!usuario && Number(v.contratante_id) === Number(usuario.id);
      setVagas(lista.filter((v: any) => ehMinha(v) || !v.minha_candidatura));
    } catch (e: any) { setErro(e?.message || 'Não foi possível carregar o mural'); }
    finally { setCarregando(false); }
  }, [usuario]);

  const carregarSino = useCallback(async () => {
    setErroSino('');
    try {
      const d = await apiFetch('/api/notificacoes/nao-lidas');
      const n = Number(d?.data?.nao_lidas ?? d?.nao_lidas);
      if (!Number.isFinite(n)) throw new Error('Notificações: resposta da API fora do formato esperado');
      setNaoLidas(n);
    } catch (e: any) { setErroSino(e?.message || 'Não foi possível carregar as notificações'); }
  }, []);

  useEffect(() => { carregar(); carregarSino(); }, [carregar, carregarSino]);
  useEffect(() => navigation?.addListener?.('focus', () => { carregarSino(); }), [navigation, carregarSino]);

  const visiveis = useMemo(() => {
    const texto = busca.trim().toLowerCase();
    const filtradas = vagas.filter((v: any) => !texto ||
      `${v.titulo || ''} ${v.descricao || ''} ${v.funcao || ''} ${cidadeVaga(v)} ${v.bairro || ''}`
        .toLowerCase().includes(texto));
    return [...filtradas].sort((a: any, b: any) => {
      if (ordem === 'maior') return valorVaga(b) - valorVaga(a);
      if (ordem === 'menor') return valorVaga(a) - valorVaga(b);
      const da = a.data_inicio ? new Date(a.data_inicio).getTime() : 0;
      const db = b.data_inicio ? new Date(b.data_inicio).getTime() : 0;
      return da - db;
    });
  }, [vagas, busca, ordem]);

  return (
    <TelaBase titulo="Mural de vagas" subtitulo={`${visiveis.length} vaga(s) aberta(s)`}
      atualizando={carregando} onAtualizar={() => { carregar(); carregarSino(); }}>
      <View style={[styles.linha, { justifyContent: 'space-between', marginBottom: 12 }]}>
        <Text style={styles.caption}>Toque em uma vaga para ver os detalhes</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Notificacoes')}
          accessibilityRole="button" accessibilityLabel="Notificações"
          style={{ padding: 8, position: 'relative' }}>
          <Icone nome="bell" tamanho={26} />
          {!!naoLidas && (
            <View style={[styles.badge, { position: 'absolute', top: 0, right: 0, paddingHorizontal: 6 }]}>
              <Text style={styles.badgeText}>{naoLidas > 99 ? '99+' : naoLidas}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
      <ErrorBox msg={erroSino} />
      <ErrorBox msg={erro} />
      <TextInput style={styles.input} value={busca} onChangeText={setBusca}
        placeholder="Buscar por título, função, cidade, bairro..."
        placeholderTextColor={palette.placeholder} accessibilityLabel="Buscar no mural" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {ORDENS.map((o) => (
          <TouchableOpacity key={o.k} onPress={() => setOrdem(o.k)} accessibilityRole="button"
            accessibilityLabel={`Ordenar por ${o.label}`}
            style={ordem === o.k ? styles.chipAtivo : styles.chip}>
            <Text style={ordem === o.k ? styles.chipTextAtivo : styles.chipText}>{o.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {carregando && vagas.length === 0 ? (
        <View style={styles.card}><Text style={styles.body}>Carregando mural...</Text></View>
      ) : visiveis.length === 0 ? (
        <View style={styles.cardSmall}>
          <Text style={styles.body}>{busca ? 'Nenhuma vaga com essa busca.' : 'Nenhuma vaga no mural agora.'}</Text>
          {tipo !== 'FREELA' ? (
            <View style={{ marginTop: 12 }}>
              <AppButton title="Publicar vaga" onPress={() => navigation.navigate('Publicar')} />
            </View>
          ) : null}
        </View>
      ) : visiveis.map((vaga: any) => {
        const ehMinha = !!usuario && Number(vaga.contratante_id) === Number(usuario.id);
        const cidade = cidadeVaga(vaga);
        return (
          <TouchableOpacity key={String(vaga.id)} style={styles.card} accessibilityRole="button"
            accessibilityLabel={`Ver detalhes de ${vaga.titulo || vaga.funcao || 'vaga'}`}
            onPress={() => navigation.navigate('DetalheVaga', { vaga })}>
            <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
              <Text style={[styles.body, { fontWeight: '900', flex: 1 }]}>{vaga.titulo || vaga.funcao || 'Vaga'}</Text>
              <View style={styles.badge}><Text style={styles.badgeText}>{vaga.status || vaga.status_chave || 'ABERTA'}</Text></View>
            </View>
            {!!vaga.funcao && <Text style={styles.caption}>{vaga.funcao}</Text>}
            {!!vaga.descricao && <Text style={[styles.bodySmall, { marginTop: 6 }]} numberOfLines={2}>{vaga.descricao}</Text>}
            <View style={[styles.linha, { justifyContent: 'space-between', marginTop: 10 }]}>
              <View>
                <Text style={styles.caption}>Você recebe</Text>
                <Text style={[styles.body, { fontWeight: '900' }]}>{formatarReais(valorVaga(vaga))}</Text>
              </View>
              <View>
                <Text style={styles.caption}>Início</Text>
                <Text style={[styles.body, { fontWeight: '900' }]}>{dataCurta(vaga.data_inicio)}</Text>
              </View>
              <Icone nome="chevron-right" tamanho={22} cor={palette.link} />
            </View>
            {!!cidade && <Text style={[styles.bodySmall, { marginTop: 6 }]}>{cidade}{vaga.bairro ? ` • ${vaga.bairro}` : ''}</Text>}
            {ehMinha ? (
              <View style={[styles.badge, { marginTop: 8 }]}><Text style={styles.badgeText}>Sua vaga</Text></View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </TelaBase>
  );
}
