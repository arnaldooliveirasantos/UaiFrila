// Meus Trampos — mesmas APIs do PainelMeusTrampos web.
// Erro parcial é nomeado por seção (publicadas/candidaturas/avaliações),
// nunca escondido. Conversa abre na tela de chat (ChatConversa).
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { tipoDoUsuario, useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { formatarReais } from '../../services/api';
import {
  VagaService, dataCurta, dataHoraCurta, horaCurta, rotuloCandidatura,
  turnoHoraFim, turnoHoraInicio, turnoValorServico, turnoValorTransporte,
} from '../../services/VagaService';

export function TelaTrampos({ navigation }: any) {
  const { styles, palette } = useTheme();
  const { usuario } = useAuth();
  const tipo = tipoDoUsuario(usuario);
  const mostraPublicadas = tipo !== 'FREELA';
  const mostraCandidaturas = tipo !== 'CONTRATANTE';

  const [vagas, setVagas] = useState<any[]>([]);
  const [candidaturas, setCandidaturas] = useState<any[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [turnosDados, setTurnosDados] = useState<Record<number, any>>({});
  const [carregandoTurnosId, setCarregandoTurnosId] = useState<number | null>(null);
  const [acaoId, setAcaoId] = useState<string>('');
  const [cancelando, setCancelando] = useState<{ id: number; motivo: string; aceita: boolean } | null>(null);
  const [avaliando, setAvaliando] = useState<Record<number, { nota: number; comentario: string }>>({});

  const carregar = useCallback(async () => {
    setCarregando(true); setErro('');
    const falhas: string[] = [];
    const [rv, rc, ra] = await Promise.allSettled([
      mostraPublicadas ? VagaService.minhas() : Promise.resolve([]),
      mostraCandidaturas ? VagaService.minhasCandidaturas() : Promise.resolve([]),
      mostraCandidaturas ? VagaService.avaliacoesPendentes() : Promise.resolve([]),
    ]);
    if (rv.status === 'fulfilled') setVagas(rv.value);
    else falhas.push(`vagas publicadas: ${(rv.reason as any)?.message || 'erro'}`);
    if (rc.status === 'fulfilled') setCandidaturas(rc.value);
    else falhas.push(`candidaturas: ${(rc.reason as any)?.message || 'erro'}`);
    if (ra.status === 'fulfilled') setAvaliacoes(ra.value);
    else falhas.push(`avaliações pendentes: ${(ra.reason as any)?.message || 'erro'}`);
    if (falhas.length) setErro(`Não foi possível carregar ${falhas.join(' · ')}`);
    setCarregando(false);
  }, [mostraPublicadas, mostraCandidaturas]);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => navigation?.addListener?.('focus', () => { carregar(); }), [navigation, carregar]);

  const agir = async (chave: string, fn: () => Promise<void>) => {
    setAcaoId(chave); setMsg('');
    try { await fn(); }
    catch (e: any) { setErro(e?.message || 'Não foi possível concluir a ação'); }
    finally { setAcaoId(''); }
  };

  const alternarTurnos = async (cand: any) => {
    if (turnosDados[cand.id]) {
      setTurnosDados((p) => { const n = { ...p }; delete n[cand.id]; return n; });
      return;
    }
    setCarregandoTurnosId(cand.id); setErro('');
    try {
      const dados = await VagaService.trampoPorCandidatura(cand.id);
      setTurnosDados((p) => ({ ...p, [cand.id]: dados }));
    } catch (e: any) { setErro(e?.message || 'Não foi possível carregar os turnos'); }
    finally { setCarregandoTurnosId(null); }
  };
  const recarregarTurnos = async (cand: any) => {
    const dados = await VagaService.trampoPorCandidatura(cand.id);
    setTurnosDados((p) => ({ ...p, [cand.id]: dados }));
  };

  const acaoSelecao = (cand: any, acao: 'confirmar-selecao' | 'recusar-selecao') =>
    agir(`selecao-${cand.id}`, async () => {
      await VagaService.acaoSelecao(cand.id, acao);
      setMsg(acao === 'confirmar-selecao'
        ? 'Seleção confirmada! O trampo foi gerado.'
        : 'Seleção recusada. A vaga chamou o próximo da fila.');
      await carregar();
    });

  const confirmarPresenca = (cand: any, trampoId: number) =>
    agir(`presenca-${trampoId}`, async () => {
      const d: any = await VagaService.confirmarPresenca(trampoId);
      setMsg(d?.data?.ja_confirmada ? 'Presença já estava confirmada.' : 'Presença confirmada! O contratante foi avisado.');
      await recarregarTurnos(cand);
    });

  const acaoTurno = (cand: any, turno: any, acao: 'checkin' | 'checkout' | 'falta') => {
    const executar = () => agir(`turno-${turno.id}`, async () => {
      await VagaService.acaoTurno(turno.id, acao);
      await recarregarTurnos(cand);
    });
    if (acao === 'falta') {
      Alert.alert('Registrar falta', 'Confirmar que você faltou neste turno?', [
        { text: 'Voltar', style: 'cancel' },
        { text: 'Confirmar falta', style: 'destructive', onPress: executar },
      ]);
    } else executar();
  };

  const conversar = (trampo: any) =>
    agir(`conversa-${trampo.id}`, async () => {
      const conversa = await VagaService.abrirConversa(trampo);
      navigation.navigate('ChatConversa', { conversa });
    });

  const confirmarCancelarCandidatura = (cand: any) => {
    if (cancelando?.aceita && !cancelando.motivo.trim()) {
      setErro('Informe o motivo do cancelamento.');
      return;
    }
    agir(`cancelar-cand-${cand.id}`, async () => {
      await VagaService.cancelarCandidatura(cand.id, cancelando?.motivo.trim() || 'Cancelado pelo freela');
      setCandidaturas((p) => p.filter((c) => c.id !== cand.id));
      setCancelando(null);
      setMsg('Candidatura cancelada. A vaga volta a aparecer no mural.');
    });
  };

  const enviarAvaliacao = (item: any) => {
    const av = avaliando[item.trampo_id] || { nota: 5, comentario: '' };
    agir(`avaliacao-${item.trampo_id}`, async () => {
      await VagaService.avaliar(item, av.nota, av.comentario);
      setAvaliacoes((p) => p.filter((x) => x.trampo_id !== item.trampo_id));
      setMsg('Avaliação enviada. Obrigado!');
    });
  };

  return (
    <TelaBase titulo="Meus trampos" atualizando={carregando} onAtualizar={carregar}>
      <ErrorBox msg={erro} />
      <SuccessBox msg={msg} />
      {carregando && vagas.length === 0 && candidaturas.length === 0 ? (
        <View style={styles.card}><Text style={styles.body}>Carregando meus trampos...</Text></View>
      ) : null}

      {mostraPublicadas ? (
        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.body, { fontWeight: '900', fontSize: 18, marginBottom: 10 }]}>
            Vagas que publiquei ({vagas.length})
          </Text>
          {vagas.length === 0 ? (
            <View style={styles.cardSmall}>
              <Text style={styles.body}>Você ainda não publicou nenhuma vaga.</Text>
              <View style={{ marginTop: 12 }}>
                <AppButton title="Publicar vaga" onPress={() => navigation.navigate('Publicar')} />
              </View>
            </View>
          ) : vagas.map((v: any) => {
            const totalPagar = v.valor_total_pagar ?? v.calculo?.contratante_paga
              ?? (Number(v.valor_servico || 0) + Number(v.valor_transporte || 0));
            return (
              <View key={String(v.id)} style={styles.card}>
                <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                  <Text style={[styles.body, { fontWeight: '900', flex: 1 }]}>{v.titulo || v.funcao} #{v.id}</Text>
                  <View style={styles.badge}><Text style={styles.badgeText}>{v.status || '—'}</Text></View>
                </View>
                {!!v.descricao && <Text style={[styles.bodySmall, { marginTop: 6 }]} numberOfLines={2}>{v.descricao}</Text>}
                <Text style={[styles.caption, { marginTop: 6 }]}>
                  {v.cidade_nome || ''} • Total {formatarReais(totalPagar)}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  <View style={{ flex: 1, minWidth: 140 }}>
                    <AppButton title="Candidatos" variant="secondary"
                      onPress={() => navigation.navigate('Candidatos', { vagaId: v.id })} />
                  </View>
                  {v.permite_editar !== false ? (
                    <View style={{ flex: 1, minWidth: 140 }}>
                      <AppButton title="Editar vaga" variant="warning"
                        onPress={() => navigation.navigate('Publicar', { vaga: v })} />
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {mostraCandidaturas ? (
        <View>
          <Text style={[styles.body, { fontWeight: '900', fontSize: 18, marginBottom: 10 }]}>
            Minhas candidaturas ({candidaturas.length})
          </Text>

          {avaliacoes.length > 0 ? (
            <View style={styles.cardHighlight}>
              <Text style={[styles.body, { fontWeight: '900' }]}>Avaliações pendentes ({avaliacoes.length})</Text>
              <Text style={styles.caption}>Trampos finalizados que você ainda não avaliou.</Text>
              {avaliacoes.map((item: any) => {
                const av = avaliando[item.trampo_id] || { nota: 5, comentario: '' };
                return (
                  <View key={String(item.trampo_id)} style={{ marginTop: 12 }}>
                    <Text style={styles.bodySmall}>
                      {item.vaga_titulo || `Trampo #${item.trampo_id}`} — avaliar {item.avaliado_nome || `usuário #${item.avaliado_id}`}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <TouchableOpacity key={n} accessibilityRole="button" accessibilityLabel={`Nota ${n}`}
                          onPress={() => setAvaliando((p) => ({ ...p, [item.trampo_id]: { ...av, nota: n } }))}
                          style={av.nota === n ? styles.chipAtivo : styles.chip}>
                          <Text style={av.nota === n ? styles.chipTextAtivo : styles.chipText}>{n} ★</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput style={[styles.input, { marginTop: 10 }]} value={av.comentario}
                      onChangeText={(t) => setAvaliando((p) => ({ ...p, [item.trampo_id]: { ...av, comentario: t } }))}
                      placeholder="Comentário (opcional)" placeholderTextColor={palette.placeholder} />
                    <AppButton title="Enviar avaliação" loading={acaoId === `avaliacao-${item.trampo_id}`}
                      onPress={() => enviarAvaliacao(item)} />
                  </View>
                );
              })}
            </View>
          ) : null}

          {candidaturas.length === 0 ? (
            <View style={styles.cardSmall}>
              <Text style={styles.body}>Você ainda não se candidatou a nenhuma vaga.</Text>
              <View style={{ marginTop: 12 }}>
                <AppButton title="Ver o mural" onPress={() => navigation.navigate('Mural')} />
              </View>
            </View>
          ) : candidaturas.map((c: any) => {
            const st = String(c.status || '').toUpperCase();
            const aceita = st === 'ACEITA';
            const dados = turnosDados[c.id];
            const podeCancelar = ['PENDENTE', 'EM_ANALISE', 'SELECIONADO', 'LISTA_ESPERA', 'ACEITA'].includes(st);
            return (
              <View key={String(c.id)} style={styles.card}>
                <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                  <Text style={[styles.body, { fontWeight: '900', flex: 1 }]}>
                    {c.vaga_titulo || c.titulo || `Vaga #${c.vaga_id}`}
                  </Text>
                  <View style={styles.badge}><Text style={styles.badgeText}>{rotuloCandidatura(c.status)}</Text></View>
                </View>
                {!!c.vaga_descricao && <Text style={[styles.bodySmall, { marginTop: 6 }]} numberOfLines={2}>{c.vaga_descricao}</Text>}
                <Text style={[styles.caption, { marginTop: 6 }]}>
                  {c.vaga_data_inicio ? dataCurta(c.vaga_data_inicio) : ''} • Serviço {formatarReais(c.vaga_valor_servico ?? c.valor_servico)} • Transporte {formatarReais(c.vaga_valor_transporte ?? c.valor_transporte)}
                </Text>

                {st === 'SELECIONADO' ? (
                  <View style={[styles.cardSmall, { marginTop: 12 }]}>
                    <Text style={styles.bodySmall}>
                      Você foi selecionado! Confirme até {dataHoraCurta(c.prazo_resposta_ate)} — sem confirmar, a vaga chama o próximo da fila.
                    </Text>
                    <View style={{ gap: 8, marginTop: 10 }}>
                      <AppButton title="Confirmar seleção" loading={acaoId === `selecao-${c.id}`}
                        onPress={() => acaoSelecao(c, 'confirmar-selecao')} />
                      <AppButton title="Recusar seleção" variant="danger" disabled={acaoId === `selecao-${c.id}`}
                        onPress={() => acaoSelecao(c, 'recusar-selecao')} />
                    </View>
                  </View>
                ) : null}
                {st === 'LISTA_ESPERA' ? (
                  <Text style={[styles.bodySmall, { marginTop: 8 }]}>
                    Lista de espera — posição {c.posicao_lista_espera ?? '—'}. Se alguém desistir, você é chamado automaticamente.
                  </Text>
                ) : null}

                {aceita ? (
                  <View style={{ marginTop: 12 }}>
                    <AppButton variant="secondary"
                      title={carregandoTurnosId === c.id ? 'Carregando turnos...' : dados ? 'Ocultar turnos' : 'Ver turnos do trampo'}
                      loading={carregandoTurnosId === c.id} onPress={() => alternarTurnos(c)} />
                    {dados ? (
                      <View style={[styles.cardSmall, { marginTop: 10 }]}>
                        {!dados.trampo ? (
                          <Text style={styles.bodySmall}>Trampo ainda não gerado. Aguarde o contratante confirmar.</Text>
                        ) : null}
                        {(dados.turnos || []).map((tt: any) => {
                          const tst = String(tt.status || '').toUpperCase();
                          return (
                            <View key={String(tt.id)} style={{ marginBottom: 10 }}>
                              <View style={[styles.linha, { justifyContent: 'space-between' }]}>
                                <Text style={[styles.bodySmall, { fontWeight: '900' }]}>
                                  {dataCurta(tt.data)} • {horaCurta(turnoHoraInicio(tt))}–{horaCurta(turnoHoraFim(tt))}
                                </Text>
                                <View style={styles.badge}><Text style={styles.badgeText}>{tt.status}</Text></View>
                              </View>
                              <Text style={styles.caption}>
                                Serviço {formatarReais(turnoValorServico(tt))}
                                {turnoValorTransporte(tt) > 0 ? ` • Transporte ${formatarReais(turnoValorTransporte(tt))}` : ''}
                              </Text>
                              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                                {tst === 'AGENDADO' ? (
                                  <TouchableOpacity style={styles.chip} accessibilityRole="button"
                                    onPress={() => acaoTurno(c, tt, 'checkin')}>
                                    <Text style={styles.chipText}>Check-in</Text>
                                  </TouchableOpacity>
                                ) : null}
                                {tst === 'EM_ANDAMENTO' ? (
                                  <TouchableOpacity style={styles.chip} accessibilityRole="button"
                                    onPress={() => acaoTurno(c, tt, 'checkout')}>
                                    <Text style={styles.chipText}>Check-out (concluir)</Text>
                                  </TouchableOpacity>
                                ) : null}
                                {tst === 'AGENDADO' || tst === 'EM_ANDAMENTO' ? (
                                  <TouchableOpacity style={styles.chip} accessibilityRole="button"
                                    onPress={() => acaoTurno(c, tt, 'falta')}>
                                    <Text style={styles.chipText}>Falta</Text>
                                  </TouchableOpacity>
                                ) : null}
                              </View>
                            </View>
                          );
                        })}
                        <Text style={[styles.bodySmall, { fontWeight: '900', marginTop: 4 }]}>
                          Valor a receber pelos turnos concluídos: {formatarReais(dados.valor_a_pagar)}
                        </Text>
                        {dados.trampo?.id ? (
                          <View style={{ gap: 8, marginTop: 12 }}>
                            {dados.trampo.presenca_confirmada_em ? (
                              <View style={styles.badge}>
                                <Text style={styles.badgeText}>Presença confirmada em {dataHoraCurta(dados.trampo.presenca_confirmada_em)}</Text>
                              </View>
                            ) : (
                              <AppButton title="Confirmar presença" loading={acaoId === `presenca-${dados.trampo.id}`}
                                onPress={() => confirmarPresenca(c, dados.trampo.id)} />
                            )}
                            <AppButton title="Conversar com contratante" variant="secondary"
                              loading={acaoId === `conversa-${dados.trampo.id}`}
                              onPress={() => conversar(dados.trampo)} />
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {podeCancelar ? (
                  cancelando?.id === c.id ? (
                    <View style={{ marginTop: 12 }}>
                      <Text style={styles.body}>Cancelar sua candidatura?</Text>
                      {aceita ? (
                        <TextInput style={[styles.input, { marginTop: 10 }]} value={cancelando?.motivo ?? ''}
                          onChangeText={(t) => setCancelando((atual) => atual ? { ...atual, motivo: t } : atual)}
                          placeholder="Motivo do cancelamento (obrigatório)"
                          placeholderTextColor={palette.placeholder} />
                      ) : null}
                      <View style={{ gap: 8, marginTop: 10 }}>
                        <AppButton title="Confirmar cancelamento" variant="danger"
                          loading={acaoId === `cancelar-cand-${c.id}`}
                          onPress={() => confirmarCancelarCandidatura(c)} />
                        <AppButton title="Voltar" variant="secondary" onPress={() => setCancelando(null)} />
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity style={[styles.linha, { marginTop: 12, alignSelf: 'flex-start' }]}
                      accessibilityRole="button" accessibilityLabel="Cancelar candidatura"
                      onPress={() => setCancelando({ id: c.id, motivo: '', aceita })}>
                      <Icone nome="x-circle" tamanho={18} cor={palette.danger} />
                      <Text style={styles.linkText}>Cancelar candidatura</Text>
                    </TouchableOpacity>
                  )
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </TelaBase>
  );
}
