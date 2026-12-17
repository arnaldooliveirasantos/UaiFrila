import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiFetch, listaDaApi } from '../../services/api';

function formatarData(valor: any): string {
  if (!valor) return '';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleDateString('pt-BR') + ' às ' + data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function TelaChat({ navigation }: any) {
  const { styles, palette } = useTheme();
  const [conversas, setConversas] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async (refresh = false) => {
    if (refresh) setAtualizando(true); else setCarregando(true);
    setErro('');
    try {
      const resposta = await apiFetch('/api/conversas/minhas');
      setConversas(listaDaApi(resposta, 'Conversas'));
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível carregar as conversas');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  return (
    <TelaBase titulo="Chat" subtitulo="Conversas dos seus trampos." atualizando={atualizando} onAtualizar={() => carregar(true)}>
      <ErrorBox msg={erro} />
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando conversas...</Text>
        </View>
      ) : conversas.length === 0 && !erro ? (
        <View style={styles.card}>
          <Text style={styles.body}>Nenhuma conversa ainda. Aceite um trampo ou seja aceito em um trampo para conversar aqui.</Text>
        </View>
      ) : conversas.map((conversa: any) => {
        const titulo = conversa.outro_nome || conversa.trampo_titulo || `Trampo #${conversa.trampo_id ?? conversa.trampoId ?? conversa.id}`;
        const ultima = conversa.ultima_mensagem_at || conversa.ultimaMensagemAt || conversa.criado_em || conversa.createdAt;
        return (
          <TouchableOpacity
            key={String(conversa.id)}
            style={styles.card}
            accessibilityRole="button"
            accessibilityLabel={`Abrir conversa ${titulo}`}
            onPress={() => navigation.navigate('ChatConversa', { conversa })}>
            <View style={[styles.linha, { justifyContent: 'space-between' }]}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.body, { fontWeight: '900' }]}>{titulo}</Text>
                <Text style={styles.caption}>Conversa #{conversa.id}{ultima ? ` • ${formatarData(ultima)}` : ''}</Text>
              </View>
              <Icone nome="message-circle" tamanho={24} cor={palette.link} />
            </View>
          </TouchableOpacity>
        );
      })}
      {!carregando && erro ? <AppButton title="Tentar de novo" onPress={() => carregar()} /> : null}
    </TelaBase>
  );
}

export default TelaChat;
