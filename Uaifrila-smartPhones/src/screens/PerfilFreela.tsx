import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';
// APP — Perfil do freela. Recebe { usuarioId } por navigation.
// Dados da API (GET /api/usuarios/:id + GET /api/minhas-funcoes quando
// for o proprio perfil). Sem dados fixos.
// NOVO MODELO: CTA em barra fixa inferior (Conversar).
export function PerfilFreela({ route, navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const usuarioId = route?.params?.usuarioId;
  const [usuario, setUsuario] = useState<any>(route?.params?.usuario || null);
  const [funcoes, setFuncoes] = useState<any[]>([]);
  const [erro, setErro] = useState('');
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        if (usuarioId) { const d: any = await apiFetch('/api/usuarios/' + usuarioId); if (vivo) setUsuario(d?.data || d); }
        const f: any = await apiFetch('/api/minhas-funcoes'); if (vivo) setFuncoes(f?.data || f || []);
      } catch (e: any) { if (vivo) setErro(e?.message || 'Não foi possível carregar o perfil'); }
    })();
    return () => { vivo = false; };
  }, [usuarioId]);
  if (erro) return (<View style={styles.scroll}><Text style={styles.errorText}>{erro}</Text></View>);
  if (!usuario) return (<View style={styles.scroll}><ActivityIndicator /></View>);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Text style={styles.linkText}>‹ Voltar</Text></TouchableOpacity>
        <Text style={styles.title}>{usuario.nome || usuario.email}</Text>
        <Text style={styles.subtitle}>{usuario.tipo || ''}{usuario.cidade ? ' • ' + usuario.cidade : ''}</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Funções</Text>
          {!funcoes.length && <Text style={styles.subtitle}>Nenhuma função cadastrada.</Text>}
          {funcoes.map((f: any) => (<Text key={f.id ?? f.funcao_id} style={styles.subtitle}>• {f.nome || f.funcao_nome}</Text>))}
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Trampos</Text>
          <Text style={styles.subtitle}>Concluídos: {usuario.trampos_concluidos ?? usuario.tramposConcluidos ?? '-'}</Text>
          <Text style={styles.subtitle}>Avaliação média: {usuario.avaliacao_media ?? usuario.avaliacaoMedia ?? '-'}</Text>
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
        <TouchableOpacity onPress={() => navigation.navigate('ChatTrampo')} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>Conversar</Text></TouchableOpacity>
      </View>
    </View>
  );
}
