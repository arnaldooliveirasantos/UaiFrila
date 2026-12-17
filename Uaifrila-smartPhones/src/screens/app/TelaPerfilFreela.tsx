import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiFetch, formatarReais, listaDaApi } from '../../services/api';

function formatarData(valor: any): string {
  if (!valor) return '';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? String(valor) : data.toLocaleDateString('pt-BR');
}

export function TelaPerfilFreela({ navigation, route }: any) {
  const { styles, palette } = useTheme();
  const usuarioId = Number(route?.params?.usuarioId);
  const [perfil, setPerfil] = useState<any>(null);
  const [avaliacoes, setAvaliacoes] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async (refresh = false) => {
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      setErro('Usuário inválido. Volte e escolha um freela da lista.');
      setCarregando(false);
      return;
    }
    if (refresh) setAtualizando(true); else setCarregando(true);
    setErro('');
    const erros: string[] = [];
    try {
      const resposta = await apiFetch(`/api/usuarios/${usuarioId}`);
      const usuario = resposta?.data;
      if (!usuario?.id) throw new Error('API não retornou o perfil do freela');
      setPerfil(usuario);
    } catch (e: any) {
      erros.push(e?.message || 'Não foi possível carregar o perfil do freela');
    }
    try {
      const resposta = await apiFetch(`/api/avaliacoes/avaliado/${usuarioId}`);
      setAvaliacoes(listaDaApi(resposta, 'Avaliações'));
    } catch (e: any) {
      erros.push(e?.message || 'Não foi possível carregar as avaliações');
    }
    setErro(erros.join('\n'));
    setCarregando(false);
    setAtualizando(false);
  }, [usuarioId]);

  useEffect(() => { carregar(); }, [carregar]);

  const nome = perfil?.nome_completo || perfil?.nome || 'Perfil do freela';
  const inicial = String(nome).trim().charAt(0).toUpperCase() || 'U';
  const fotoValida = typeof perfil?.foto === 'string' && (perfil.foto.startsWith('data:image/') || perfil.foto.startsWith('http://') || perfil.foto.startsWith('https://'));
  const cidade = perfil?.endereco_ativo_cidade || perfil?.cidade_nome || perfil?.cidade;
  const bairro = perfil?.endereco_ativo_bairro || perfil?.bairro;

  return (
    <TelaBase titulo="Perfil do freela" navigation={navigation} voltar atualizando={atualizando} onAtualizar={() => carregar(true)}>
      <ErrorBox msg={erro} />
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando perfil...</Text>
        </View>
      ) : perfil ? (
        <>
          <View style={styles.card}>
            <View style={[styles.linha, { alignItems: 'flex-start' }]}>
              {fotoValida ? (
                <Image source={{ uri: perfil.foto }} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: palette.border }} accessibilityLabel={`Foto de ${nome}`} />
              ) : (
                <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: palette.border, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={[styles.title, styles.chipTextAtivo, { marginBottom: 0 }]}>{inicial}</Text>
                </View>
              )}
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.title, { fontSize: 22, marginBottom: 0 }]}>{nome}</Text>
                {!!perfil.funcao_principal && <Text style={styles.body}>{perfil.funcao_principal}</Text>}
                {!!(cidade || bairro) && (
                  <View style={[styles.linha, { gap: 6 }]}>
                    <Icone nome="map-pin" tamanho={16} cor={palette.link} />
                    <Text style={[styles.bodySmall, { flex: 1 }]}>{[bairro, cidade].filter(Boolean).join(' - ')}</Text>
                  </View>
                )}
                {perfil.valor_hora_base !== undefined && perfil.valor_hora_base !== null ? (
                  <Text style={[styles.body, { fontWeight: '900' }]}>{formatarReais(perfil.valor_hora_base)}/hora</Text>
                ) : null}
              </View>
            </View>
            {!!perfil.bio && <Text style={[styles.bodySmall, { marginTop: 14 }]}>{perfil.bio}</Text>}
            <View style={[styles.linha, { flexWrap: 'wrap', marginTop: 14 }]}>
              {perfil.avaliacao_media !== undefined && perfil.avaliacao_media !== null ? (
                <View style={styles.badge}><Text style={styles.badgeText}>Média {Number(perfil.avaliacao_media).toFixed(1)}</Text></View>
              ) : null}
              {perfil.total_avaliacoes !== undefined && perfil.total_avaliacoes !== null ? (
                <View style={styles.chip}><Text style={styles.chipText}>{perfil.total_avaliacoes} avaliações</Text></View>
              ) : null}
              {perfil.tem_mei ? <View style={styles.chip}><Text style={styles.chipText}>MEI</Text></View> : null}
            </View>
          </View>

          <Text style={[styles.body, { fontWeight: '900', marginBottom: 12 }]}>Avaliações recebidas</Text>
          {avaliacoes.length === 0 && !erro ? (
            <View style={styles.card}><Text style={styles.body}>Nenhuma avaliação recebida ainda.</Text></View>
          ) : avaliacoes.map((avaliacao: any) => (
            <View key={String(avaliacao.id)} style={styles.cardSmall}>
              <View style={[styles.linha, { justifyContent: 'space-between' }]}>
                <View style={[styles.linha, { gap: 6 }]}>
                  <Icone nome="star" tamanho={18} cor={palette.accent} />
                  <Text style={[styles.body, { fontWeight: '900' }]}>{avaliacao.nota ?? '—'}</Text>
                </View>
                {!!(avaliacao.criado_em || avaliacao.criadoEm || avaliacao.createdAt) && (
                  <Text style={styles.caption}>{formatarData(avaliacao.criado_em || avaliacao.criadoEm || avaliacao.createdAt)}</Text>
                )}
              </View>
              {!!avaliacao.comentario && <Text style={[styles.bodySmall, { marginTop: 8 }]}>{avaliacao.comentario}</Text>}
            </View>
          ))}
        </>
      ) : null}
      {!carregando && erro ? <AppButton title="Tentar de novo" onPress={() => carregar()} /> : null}
    </TelaBase>
  );
}

export default TelaPerfilFreela;
