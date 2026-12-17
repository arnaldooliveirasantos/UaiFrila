import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { BarraInferior, TelaBase } from '../../components/TelaBase';
import { ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiFetch, apiPost, listaDaApi } from '../../services/api';

function formatarData(valor: any): string {
  if (!valor) return '';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleDateString('pt-BR') + ' às ' + data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function TelaChatConversa({ navigation, route }: any) {
  const { styles, palette } = useTheme();
  const { usuario } = useAuth();
  const conversa = route?.params?.conversa;
  const conversaId = Number(conversa?.id);
  const [mensagens, setMensagens] = useState<any[]>([]);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const vivoRef = useRef(true);

  const carregarMensagens = useCallback(async () => {
    const resposta = await apiFetch(`/api/conversas/${conversaId}/mensagens`);
    const lista = listaDaApi(resposta, 'Mensagens');
    if (vivoRef.current) setMensagens(lista);
    return lista;
  }, [conversaId]);

  useEffect(() => {
    vivoRef.current = true;
    if (!Number.isInteger(conversaId) || conversaId <= 0) {
      setErro('Conversa inválida. Volte e escolha uma conversa da lista.');
      setCarregando(false);
      return () => { vivoRef.current = false; };
    }
    (async () => {
      try {
        await carregarMensagens();
        await apiPost(`/api/conversas/${conversaId}/lida`, {});
        if (vivoRef.current) setErro('');
      } catch (e: any) {
        if (vivoRef.current) setErro(e?.message || 'Não foi possível abrir a conversa');
      } finally {
        if (vivoRef.current) setCarregando(false);
      }
    })();
    return () => { vivoRef.current = false; };
  }, [carregarMensagens, conversaId]);

  useEffect(() => {
    if (!Number.isInteger(conversaId) || conversaId <= 0) return;
    let vivo = true;
    let intervalo: ReturnType<typeof setInterval> | null = null;
    // Sem valor fixo: se CHAT_POLLING_MS falhar, mostra o erro e não inventa polling.
    apiFetch('/api/variaveis/CHAT_POLLING_MS')
      .then((resposta: any) => {
        if (!vivo) return;
        const variavel = resposta?.data;
        if (!variavel || variavel.chave !== 'CHAT_POLLING_MS') throw new Error('Variável CHAT_POLLING_MS não encontrada na API');
        const bruto = variavel.valor_numerico ?? variavel.valor;
        const ms = Number(bruto);
        if (bruto === null || bruto === undefined || bruto === '' || !Number.isFinite(ms) || ms <= 0) {
          throw new Error('CHAT_POLLING_MS deve ser um número maior que zero');
        }
        intervalo = setInterval(() => {
          carregarMensagens()
            .then(() => { if (vivo) setErro(''); })
            .catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível atualizar as mensagens'); });
        }, ms);
      })
      .catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível carregar o intervalo do chat'); });
    return () => { vivo = false; if (intervalo) clearInterval(intervalo); };
  }, [carregarMensagens, conversaId]);

  const enviar = async () => {
    const mensagem = texto.trim();
    if (!mensagem || enviando || !Number.isInteger(conversaId) || conversaId <= 0) return;
    setEnviando(true);
    setErro('');
    try {
      const resposta = await apiPost(`/api/conversas/${conversaId}/mensagens`, { texto: mensagem });
      const nova = resposta?.data;
      if (nova?.id) setMensagens((atuais) => [...atuais, nova]);
      else await carregarMensagens();
      setTexto('');
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível enviar a mensagem');
    } finally {
      setEnviando(false);
    }
  };

  const titulo = conversa?.outro_nome || conversa?.trampo_titulo || `Trampo #${conversa?.trampo_id ?? conversa?.trampoId ?? conversaId}`;
  const rodape = (
    <BarraInferior>
      <View style={[styles.linha, { alignItems: 'flex-end' }]}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0, minHeight: 48, height: undefined, paddingVertical: 12 }]}
          value={texto}
          onChangeText={setTexto}
          placeholder="Escreva sua mensagem..."
          placeholderTextColor={palette.placeholder}
          multiline
          accessibilityLabel="Mensagem"
        />
        <TouchableOpacity
          style={[styles.buttonWarning, { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', opacity: enviando || !texto.trim() ? 0.55 : 1 }]}
          onPress={enviar}
          disabled={enviando || !texto.trim()}
          accessibilityRole="button"
          accessibilityLabel="Enviar mensagem">
          {enviando ? <ActivityIndicator color={palette.text} /> : <Icone nome="send" tamanho={22} cor={styles.chipTextAtivo.color as string} />}
        </TouchableOpacity>
      </View>
    </BarraInferior>
  );

  return (
    <TelaBase titulo={titulo} subtitulo={`Conversa #${conversaId}`} navigation={navigation} voltar rodape={rodape}>
      <ErrorBox msg={erro} />
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando mensagens...</Text>
        </View>
      ) : mensagens.length === 0 && !erro ? (
        <View style={styles.card}><Text style={styles.body}>Nenhuma mensagem ainda. Mande a primeira.</Text></View>
      ) : mensagens.map((mensagem: any) => {
        const minha = Number(mensagem.remetente_id ?? mensagem.remetenteId) === Number(usuario?.id);
        return (
          <View
            key={String(mensagem.id)}
            style={{
              alignSelf: minha ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              backgroundColor: minha ? palette.accent : palette.card,
              borderWidth: 2,
              borderColor: palette.border,
              paddingHorizontal: 14,
              paddingVertical: 10,
              marginBottom: 10,
            }}>
            <Text style={minha ? styles.chipTextAtivo : styles.body}>{mensagem.texto}</Text>
            {!!(mensagem.criado_em || mensagem.criadoEm || mensagem.createdAt) && (
              <Text style={[styles.caption, minha ? styles.chipTextAtivo : null, { marginTop: 6 }]}>
                {formatarData(mensagem.criado_em || mensagem.criadoEm || mensagem.createdAt)}
              </Text>
            )}
          </View>
        );
      })}
    </TelaBase>
  );
}

export default TelaChatConversa;
