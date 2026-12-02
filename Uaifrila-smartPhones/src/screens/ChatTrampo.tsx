import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';

// APP — Chat do trampo. Mesma API do site:
// GET /api/conversas/minhas | GET /api/conversas/:id/mensagens
// POST /api/conversas/:id/mensagens { texto } | POST /api/conversas/:id/lida
// Aceita route.params.conversaId para abrir direto; senao mostra a lista.
// Atualiza as mensagens a cada 5s enquanto a conversa esta aberta.
export function ChatTrampo({ route }: any) {
  const { styles } = useTheme();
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
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Chat</Text>
      {!!erro && <Text style={styles.errorText}>{erro}</Text>}
      {!ativa && (<View>
        {!conversas.length && <Text style={styles.subtitle}>Nenhuma conversa ainda. Aceite um trampo ou seja aceito em um trampo para conversar aqui.</Text>}
        {conversas.map((c: any) => (<TouchableOpacity key={c.id} onPress={() => abrir(c)} style={styles.card}><Text style={styles.subtitle}>{c.outro_nome || c.trampo_titulo || ('Trampo #' + (c.trampo_id ?? '?'))}</Text><Text style={styles.subtitle}>Conversa #{c.id}</Text></TouchableOpacity>))}
      </View>)}
      {!!ativa && (<View>
        <TouchableOpacity onPress={() => setAtiva(null)}><Text style={styles.linkText}>‹ Voltar para conversas</Text></TouchableOpacity>
        <Text style={styles.subtitle}>{ativa.outro_nome || ativa.trampo_titulo || ('Conversa #' + ativa.id)}</Text>
        {mensagens.map((m: any) => (<View key={m.id} style={[styles.card, Number(m.remetente_id ?? m.remetenteId) === usuarioId ? { backgroundColor: '#FFC700' } : null]}><Text style={styles.subtitle}>{m.texto}</Text></View>))}
        <TextInput value={texto} onChangeText={setTexto} placeholder="Escreva sua mensagem..." style={styles.input} />
        <TouchableOpacity onPress={enviar} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>Enviar</Text></TouchableOpacity>
      </View>)}
    </ScrollView>
  );
}
