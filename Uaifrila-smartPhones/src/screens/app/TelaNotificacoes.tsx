import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiFetch, apiPut, listaDaApi } from '../../services/api';

const TIPO_ROTULO: Record<string, string> = {
  CANDIDATURA_ACEITA: 'Candidatura aceita',
  CANDIDATURA_RECUSADA: 'Candidatura não selecionada',
  CANDIDATURA_CANCELADA: 'Candidatura cancelada',
  CANCELAMENTO_CANDIDATURA: 'Cancelamento de candidatura',
  VAGA_CANCELADA: 'Vaga cancelada',
  VAGA_FINALIZADA: 'Vaga finalizada',
  VAGA_CRIADA: 'Nova vaga',
  AVALIACAO_RECEBIDA: 'Avaliação recebida',
  PAGAMENTO_RECEBIDO: 'Pagamento recebido',
  CANDIDATURA_SELECIONADA: 'Você foi selecionado — confirme!',
  CANDIDATURA_SELECIONADO: 'Você foi selecionado — confirme!',
  SELECAO_CHAMADA_FILA: 'Sua vez! Chamado da lista de espera',
  SELECAO_CONFIRMADA: 'Seleção confirmada pelo freela',
  SELECAO_RECUSADA: 'Seleção recusada pelo freela',
  SELECAO_EXPIRADA: 'Prazo de confirmação expirado',
  CANDIDATURA_CONFIRMADA: 'Freela confirmou a seleção',
  PRESENCA_CONFIRMADA: 'Presença confirmada',
};

function rotuloTipo(tipo: string): string {
  return TIPO_ROTULO[tipo] || String(tipo || '').replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
}
function iconeTipo(tipo: string): string {
  if (tipo.includes('ACEITA') || tipo.includes('CONFIRMADA')) return 'check-circle';
  if (tipo.includes('CANCEL') || tipo.includes('RECUS') || tipo.includes('EXPIRADA')) return 'x-circle';
  if (tipo.includes('VAGA')) return 'briefcase';
  if (tipo.includes('AVALIACAO')) return 'star';
  if (tipo.includes('PAGAMENTO')) return 'dollar-sign';
  return 'bell';
}
function formatarData(valor: any): string {
  if (!valor) return '';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleDateString('pt-BR') + ' às ' + data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

type Filtro = 'TODAS' | 'NAO_LIDAS' | 'LIDAS';

export function TelaNotificacoes({ navigation }: any) {
  const { styles, palette } = useTheme();
  const [notificacoes, setNotificacoes] = useState<any[]>([]);
  const [filtro, setFiltro] = useState<Filtro>('TODAS');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [marcandoId, setMarcandoId] = useState<number | null>(null);
  const [marcandoTodas, setMarcandoTodas] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async (refresh = false) => {
    if (refresh) setAtualizando(true); else setCarregando(true);
    setErro('');
    try {
      const resposta = await apiFetch('/api/notificacoes/minhas');
      setNotificacoes(listaDaApi(resposta, 'Notificações'));
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível carregar as notificações');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const naoLidas = useMemo(() => notificacoes.filter((n) => !(n.lida ?? n.lido)), [notificacoes]);
  const filtradas = useMemo(() => notificacoes.filter((n) => {
    const lida = !!(n.lida ?? n.lido);
    if (filtro === 'NAO_LIDAS') return !lida;
    if (filtro === 'LIDAS') return lida;
    return true;
  }), [notificacoes, filtro]);

  const marcarComoLida = async (id: number) => {
    setMarcandoId(id);
    setErro('');
    try {
      await apiPut(`/api/notificacoes/${id}/lida`, {});
      setNotificacoes((atuais) => atuais.map((n) => Number(n.id) === id ? { ...n, lida: true } : n));
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível marcar como lida');
    } finally {
      setMarcandoId(null);
    }
  };

  const marcarTodasComoLidas = async () => {
    setMarcandoTodas(true);
    setErro('');
    try {
      await apiPut('/api/notificacoes/lidas/todas', {});
      setNotificacoes((atuais) => atuais.map((n) => ({ ...n, lida: true })));
    } catch (e: any) {
      // Se a API falhar, nada é marcado localmente.
      setErro(e?.message || 'Não foi possível marcar todas como lidas');
    } finally {
      setMarcandoTodas(false);
    }
  };

  const filtros: { chave: Filtro; rotulo: string }[] = [
    { chave: 'TODAS', rotulo: `Todas (${notificacoes.length})` },
    { chave: 'NAO_LIDAS', rotulo: `Não lidas (${naoLidas.length})` },
    { chave: 'LIDAS', rotulo: `Lidas (${notificacoes.length - naoLidas.length})` },
  ];

  return (
    <TelaBase titulo="Notificações" subtitulo="Avisos sobre suas candidaturas, vagas e pagamentos." navigation={navigation} voltar atualizando={atualizando} onAtualizar={() => carregar(true)}>
      <ErrorBox msg={erro} />
      <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
        {filtros.map((item) => (
          <TouchableOpacity key={item.chave} onPress={() => setFiltro(item.chave)} style={filtro === item.chave ? styles.chipAtivo : styles.chip} accessibilityRole="button">
            <Text style={filtro === item.chave ? styles.chipTextAtivo : styles.chipText}>{item.rotulo}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {naoLidas.length > 0 ? (
        <View style={{ marginBottom: 12 }}>
          <AppButton title="Marcar todas como lidas" variant="secondary" loading={marcandoTodas} onPress={marcarTodasComoLidas} />
        </View>
      ) : null}
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando notificações...</Text>
        </View>
      ) : filtradas.length === 0 && !erro ? (
        <View style={styles.card}>
          <Text style={styles.body}>{filtro === 'NAO_LIDAS' ? 'Nenhuma notificação não lida.' : filtro === 'LIDAS' ? 'Nenhuma notificação lida ainda.' : 'Nenhuma notificação por aqui ainda. Quando algo acontecer com suas vagas ou candidaturas, aparece aqui.'}</Text>
        </View>
      ) : filtradas.map((notificacao: any) => {
        const lida = !!(notificacao.lida ?? notificacao.lido);
        const tipo = String(notificacao.tipo || '');
        const data = notificacao.criado_em || notificacao.criadoEm || notificacao.createdAt || notificacao.created_at;
        return (
          <View key={String(notificacao.id)} style={styles.cardSmall}>
            <View style={[styles.linha, { alignItems: 'flex-start' }]}>
              <Icone nome={iconeTipo(tipo)} tamanho={24} cor={lida ? palette.subtitle : palette.link} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.body, { fontWeight: '900' }]}>{notificacao.titulo || rotuloTipo(tipo)}</Text>
                <Text style={styles.caption}>{rotuloTipo(tipo)}{data ? ` • ${formatarData(data)}` : ''}</Text>
              </View>
              <View style={styles.badge}><Text style={styles.badgeText}>{lida ? 'Lida' : 'Nova'}</Text></View>
            </View>
            {!!notificacao.mensagem && <Text style={[styles.bodySmall, { marginTop: 10 }]}>{notificacao.mensagem}</Text>}
            {!lida ? (
              <View style={{ marginTop: 12 }}>
                <AppButton title="Marcar como lida" variant="secondary" loading={marcandoId === Number(notificacao.id)} onPress={() => marcarComoLida(Number(notificacao.id))} />
              </View>
            ) : null}
          </View>
        );
      })}
      {!carregando && erro ? <AppButton title="Tentar de novo" onPress={() => carregar()} /> : null}
    </TelaBase>
  );
}

export default TelaNotificacoes;
