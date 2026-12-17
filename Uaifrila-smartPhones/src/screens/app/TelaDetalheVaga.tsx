// Detalhe da vaga: turnos da API, valores, cidade e função.
// Freela/DUAL candidata (POST /api/candidaturas); dono edita/cancela.
// Barra inferior fixa com total + ação principal.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { tipoDoUsuario, useAuth } from '../../context/AuthContext';
import { BarraInferior, TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { formatarReais } from '../../services/api';
import { VagaService, cidadeVaga, dataCurta, horaCurta, turnoHoraFim, turnoHoraInicio, turnoValorServico, turnoValorTransporte, valorVaga } from '../../services/VagaService';

export function TelaDetalheVaga({ route, navigation }: any) {
  const { styles } = useTheme();
  const { usuario } = useAuth();
  const tipo = tipoDoUsuario(usuario);
  const vaga = route?.params?.vaga ?? {};
  const ehMinha = !!usuario && Number(vaga.contratante_id) === Number(usuario.id);
  const podeCandidatar = (tipo === 'FREELA' || tipo === 'DUAL') && !ehMinha && !vaga.minha_candidatura;

  const [turnos, setTurnos] = useState<any[]>([]);
  const [erroTurnos, setErroTurnos] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [agindo, setAgindo] = useState(false);
  const [candidatou, setCandidatou] = useState(!!vaga.minha_candidatura);
  const [cancelada, setCancelada] = useState(false);

  const carregarTurnos = useCallback(async () => {
    setCarregando(true); setErroTurnos('');
    try { setTurnos(await VagaService.turnosDaVaga(Number(vaga.id))); }
    catch (e: any) { setErroTurnos(e?.message || 'Não foi possível carregar os turnos'); }
    finally { setCarregando(false); }
  }, [vaga.id]);
  useEffect(() => { carregarTurnos(); }, [carregarTurnos]);

  const totalTurnos = turnos.reduce(
    (s, t) => s + turnoValorServico(t) + turnoValorTransporte(t), 0);
  const total = totalTurnos > 0 ? totalTurnos : valorVaga(vaga) + Number(vaga.valor_transporte || 0);
  const cidade = cidadeVaga(vaga);

  const candidatar = async () => {
    setAgindo(true); setErro(''); setOk('');
    try {
      await VagaService.candidatar(Number(vaga.id));
      setCandidatou(true);
      setOk('Candidatura enviada! Acompanhe em Meus Trampos.');
    } catch (e: any) { setErro(e?.message || 'Não foi possível candidatar'); }
    finally { setAgindo(false); }
  };

  const cancelar = () => {
    Alert.alert('Cancelar vaga', 'Cancelar esta vaga? Ela sai do mural.', [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Cancelar vaga', style: 'destructive',
        onPress: async () => {
          setAgindo(true); setErro(''); setOk('');
          try {
            await VagaService.cancelar(Number(vaga.id));
            setCancelada(true);
            setOk('Vaga cancelada.');
          } catch (e: any) { setErro(e?.message || 'Não foi possível cancelar a vaga'); }
          finally { setAgindo(false); }
        },
      },
    ]);
  };

  const rodape = (
    <BarraInferior>
      <View style={[styles.linha, { justifyContent: 'space-between' }]}>
        <View>
          <Text style={styles.caption}>Total</Text>
          <Text style={[styles.body, { fontWeight: '900', fontSize: 18 }]}>{formatarReais(total)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          {ehMinha ? (
            <AppButton title="Editar vaga" disabled={cancelada || vaga.permite_editar === false}
              onPress={() => navigation.navigate('Publicar', { vaga })} />
          ) : candidatou ? (
            <AppButton title="Já candidatou" disabled onPress={() => {}} />
          ) : podeCandidatar ? (
            <AppButton title="Candidatar-se" loading={agindo} onPress={candidatar} />
          ) : (
            <AppButton title="Só Freela/DUAL candidata" disabled onPress={() => {}} />
          )}
        </View>
      </View>
    </BarraInferior>
  );

  return (
    <TelaBase titulo={vaga.titulo || vaga.funcao || 'Vaga'} navigation={navigation} voltar
      atualizando={carregando} onAtualizar={carregarTurnos} rodape={rodape}>
      <View style={[styles.linha, { marginBottom: 12 }]}>
        <View style={styles.badge}><Text style={styles.badgeText}>{cancelada ? 'CANCELADA' : (vaga.status || vaga.status_chave || 'ABERTA')}</Text></View>
        {ehMinha ? <View style={styles.badge}><Text style={styles.badgeText}>Sua vaga</Text></View> : null}
      </View>
      <ErrorBox msg={erro} />
      <SuccessBox msg={ok} />
      {!!vaga.descricao && <Text style={[styles.body, { marginBottom: 12 }]}>{vaga.descricao}</Text>}

      <View style={styles.card}>
        <Text style={styles.label}>Detalhes</Text>
        {!!vaga.funcao && <Text style={styles.bodySmall}>Função: {vaga.funcao}</Text>}
        {!!cidade && <Text style={styles.bodySmall}>Cidade: {cidade}{vaga.bairro ? ` • ${vaga.bairro}` : ''}</Text>}
        {!!vaga.endereco_completo && <Text style={styles.bodySmall}>Endereço: {vaga.endereco_completo}</Text>}
        <Text style={styles.bodySmall}>Início: {dataCurta(vaga.data_inicio)}{vaga.data_fim ? ` • Fim: ${dataCurta(vaga.data_fim)}` : ''}</Text>
        {!!vaga.quantidade_vagas && <Text style={styles.bodySmall}>Pessoas necessárias: {vaga.quantidade_vagas}</Text>}
        {!!vaga.data_limite_candidatura && (
          <Text style={styles.bodySmall}>Candidatar até: {dataCurta(vaga.data_limite_candidatura)}</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Valores</Text>
        <Text style={styles.bodySmall}>Serviço: {formatarReais(vaga.valor_servico ?? vaga.valor_total)}</Text>
        <Text style={styles.bodySmall}>Transporte: {formatarReais(vaga.valor_transporte ?? 0)}</Text>
        <Text style={[styles.body, { fontWeight: '900', marginTop: 6 }]}>Total: {formatarReais(total)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Dias e turnos</Text>
        <ErrorBox msg={erroTurnos} />
        {carregando ? <Text style={styles.bodySmall}>Carregando turnos...</Text>
          : turnos.length === 0 ? <Text style={styles.bodySmall}>Nenhum turno cadastrado nesta vaga.</Text>
          : turnos.map((t: any, i: number) => (
            <View key={String(t.id ?? i)} style={{ marginBottom: 8 }}>
              <Text style={[styles.bodySmall, { fontWeight: '900' }]}>
                {dataCurta(t.data)} • {horaCurta(turnoHoraInicio(t))}–{horaCurta(turnoHoraFim(t))}
              </Text>
              <Text style={styles.caption}>
                Serviço {formatarReais(turnoValorServico(t))}
                {turnoValorTransporte(t) > 0 ? ` • Transporte ${formatarReais(turnoValorTransporte(t))}` : ''}
              </Text>
            </View>
          ))}
      </View>

      {ehMinha && !cancelada ? (
        <View style={{ gap: 10 }}>
          <AppButton title="Ver candidatos" variant="secondary"
            onPress={() => navigation.navigate('Candidatos', { vagaId: vaga.id })} />
          {vaga.permite_cancelar !== false ? (
            <AppButton title="Cancelar vaga" variant="danger" loading={agindo} onPress={cancelar} />
          ) : null}
        </View>
      ) : null}
    </TelaBase>
  );
}
