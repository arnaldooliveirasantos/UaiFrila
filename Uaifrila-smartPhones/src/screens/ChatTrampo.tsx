import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';
// APP — Chat do trampo. Mesma API do site:
// GET /api/conversas/minhas | GET /api/conversas/:id/mensagens
// POST /api/conversas/:id/mensagens { texto } | POST /api/conversas/:id/lida
// Aceita route.params.conversaId para abrir direto; senao mostra a lista.
// Atualiza as mensagens a cada 5s enquanto a conversa esta aberta.
// NOVO MODELO: lista compacta com inicial + hora; conversa com bolhas e
// campo de texto FIXO embaixo com botao enviar redondo pequeno.
export function ChatTrampo({ route }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const [conversas, setConversas] = useState<any[]>([]);
  const [ativa, setAtiva] = useState<any>(null);
  const [mensagens, setMensagens] = useState<any[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [usuarioId, setUsuarioId] = useState<number | null>(null);

  const abrir = async (c: any) => {
    setAtiva(c); setMensagens([]);
    try {
      const d: any = await apiFetch('/api/conversas/' + c.id + '/mensagens');
      setMensagens(d?.data || d || []);
      await apiFetch('/api/conversas/' + c.id + '/lida', { method: 'POST' });
    } catch (e: any) { setErro(e?.message || 'Não foi possível abrir a conversa'); }
  };
  useEffect(() => {
    let vivo = true;
    apiFetch('/api/conversas/minhas').then((d: any) => {
      const lista = d?.data || d || []; if (!vivo) return;
      setConversas(Array.isArray(lista) ? lista : []);
      const alvo = route?.params?.conversaId;
      if (alvo) { const c = lista.find((x: any) => String(x.id) === String(alvo)); if (c) abrir(c); }
    }).catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível carregar as conversas'); })
      .finally(() => { if (vivo) setCarregando(false); });
    apiFetch('/api/usuarios/me').then((d: any) => { if (vivo) setUsuarioId(Number((d?.data || d)?.id)); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  useEffect(() => {
    if (!ativa) return;
    const t = setInterval(() => { apiFetch('/api/conversas/' + ativa.id + '/mensagens').then((d: any) => setMensagens(d?.data || d || [])).catch(() => {}); }, 5000);
    return () => clearInterval(t);
  }, [ativa?.id]);
  const enviar = async () => {
    const t = texto.trim(); if (!t || !ativa) return;
    try {
      const d: any = await apiFetch('/api/conversas/' + ativa.id + '/mensagens', { method: 'POST', body: JSON.stringify({ texto: t }) });
      const nova = d?.data || d; if (nova?.id) setMensagens((m) => [...m, nova]);
      setTexto('');
    } catch (e: any) { setErro(e?.message || 'Não foi possível enviar'); }
  };
  if (carregando) return (<View style={styles.scroll}><ActivityIndicator /></View>);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: ativa ? 110 : 32 }]}>
        <Text style={styles.title}>Chat</Text>
        {!!erro && <Text style={styles.errorText}>{erro}</Text>}
        {!ativa && (<View>
          {!conversas.length && <Text style={styles.subtitle}>Nenhuma conversa ainda. Aceite um trampo ou seja aceito em um trampo para conversar aqui.</Text>}
          {conversas.map((c: any) => {
            const nome = c.outro_nome || c.trampo_titulo || ('Trampo #' + (c.trampo_id ?? '?'));
            return (<TouchableOpacity key={c.id} onPress={() => abrir(c)} style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFC700', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontWeight: '900', fontSize: 18, color: '#000' }}>{String(nome).charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.subtitle} numberOfLines={1}>{nome}</Text>
                <Text style={styles.subtitle} numberOfLines={1}>{c.ultima_mensagem || ('Conversa #' + c.id)}</Text>
              </View>
            </TouchableOpacity>);
          })}
        </View>)}
        {!!ativa && (<View>
          <TouchableOpacity onPress={() => setAtiva(null)} style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Text style={styles.linkText}>‹ Voltar para conversas</Text></TouchableOpacity>
          <Text style={styles.subtitle}>{ativa.outro_nome || ativa.trampo_titulo || ('Conversa #' + ativa.id)}</Text>
          {mensagens.map((m: any) => {
            const minha = Number(m.remetente_id ?? m.remetenteId) === usuarioId;
            return (<View key={m.id} style={{ alignSelf: minha ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: minha ? '#FFC700' : theme.card, borderWidth: 1, borderColor: theme.border, borderRadius: 12, padding: 10, marginVertical: 4 }}>
              <Text style={{ color: minha ? '#000' : theme.text }}>{m.texto}</Text>
            </View>);
          })}
        </View>)}
      </ScrollView>
      {!!ativa && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
          <TextInput value={texto} onChangeText={setTexto} placeholder="Escreva sua mensagem..." style={[styles.input, { flex: 1, marginBottom: 0 }]} onSubmitEditing={enviar} />
          <TouchableOpacity onPress={enviar} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFC700', alignItems: 'center', justifyContent: 'center' }} accessibilityLabel='Enviar mensagem'>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#000' }}>➤</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
