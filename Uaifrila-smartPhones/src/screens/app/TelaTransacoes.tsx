import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { apiFetch, formatarReais, listaDaApi } from '../../services/api';

const STATUS_LABEL: Record<string, string> = {
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  EM_ESCROW: 'Pago — em escrow',
  LIBERADO: 'Liberado ao freela',
  CANCELADO: 'Cancelado',
  REEMBOLSADO: 'Reembolsado',
  REEMBOLSO_PARCIAL: 'Reembolso parcial',
};

function formatarData(valor: any): string {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleDateString('pt-BR') + ' ' + data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function TelaTransacoes({ navigation }: any) {
  const { styles, palette } = useTheme();
  const { usuario } = useAuth();
  const [transacoes, setTransacoes] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async (refresh = false) => {
    if (refresh) setAtualizando(true); else setCarregando(true);
    setErro('');
    try {
      const resposta = await apiFetch('/api/transacoes/minhas');
      setTransacoes(listaDaApi(resposta, 'Transações'));
    } catch (e: any) {
      setErro(e?.message || 'Erro ao carregar transações');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  return (
    <TelaBase titulo={`Minhas transações (${transacoes.length})`} navigation={navigation} voltar atualizando={atualizando} onAtualizar={() => carregar(true)}>
      <ErrorBox msg={erro} />
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando transações...</Text>
        </View>
      ) : transacoes.length === 0 && !erro ? (
        <View style={styles.card}>
          <Text style={styles.body}>Nenhuma transação ainda.</Text>
          <Text style={[styles.bodySmall, { marginTop: 8 }]}>
            Uma transação aparece aqui assim que o contratante gera o pagamento da candidatura aceita
            (status "Aguardando pagamento") e muda para "Pago — em escrow" quando o pagamento é confirmado.
            O repasse ao freela acontece por turno, até 15 min após a confirmação do turno.
          </Text>
        </View>
      ) : transacoes.map((transacao: any) => {
        const souContratante = Number(transacao.contratante_id ?? transacao.contratanteId) === Number(usuario?.id);
        const valorPrincipal = souContratante
          ? (transacao.valor_total_contratante ?? transacao.valorTotalContratante)
          : (transacao.valor_liquido_freela ?? transacao.valorLiquidoFreela);
        const status = String(transacao.status || '').toUpperCase();
        return (
          <View key={String(transacao.id)} style={styles.card}>
            <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
              <Text style={[styles.body, { flex: 1, fontWeight: '900' }]}>{transacao.codigo || `Transação #${transacao.id}`}</Text>
              <View style={styles.badge}><Text style={styles.badgeText}>{STATUS_LABEL[status] || transacao.status || '—'}</Text></View>
            </View>
            <Text style={[styles.bodySmall, { marginTop: 10 }]}>
              Vaga #{transacao.vaga_id ?? transacao.vagaId ?? '—'} • {souContratante ? 'Você pagou' : 'Você recebe'} {formatarReais(valorPrincipal)}
            </Text>
            <Text style={styles.bodySmall}>
              Serviço + transporte: {formatarReais(transacao.valor_base ?? transacao.valorBase)} • Método: {transacao.metodo_pagamento ?? transacao.metodoPagamento ?? transacao.metodo ?? '—'}
            </Text>
            <Text style={styles.bodySmall}>Criada em: {formatarData(transacao.criado_em ?? transacao.criadoEm)}</Text>
            <Text style={styles.bodySmall}>Pagamento: {formatarData(transacao.data_pagamento ?? transacao.dataPagamento)}</Text>
            <Text style={styles.bodySmall}>Liberação: {formatarData(transacao.data_liberacao ?? transacao.dataLiberacao)}</Text>
            {!!transacao.observacoes && <Text style={[styles.caption, { marginTop: 8 }]}>{transacao.observacoes}</Text>}
          </View>
        );
      })}
      {!carregando && erro ? <AppButton title="Tentar de novo" onPress={() => carregar()} /> : null}
    </TelaBase>
  );
}

export default TelaTransacoes;
