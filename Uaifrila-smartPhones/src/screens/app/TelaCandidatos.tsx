// Gerenciar candidatos — mesmas APIs do PainelGerenciarCandidatos web:
// minhas vagas, candidatos da vaga, resumo da seleção, selecionar em
// lote e aceitar/recusar direto. Toque no candidato abre o perfil.
import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { VagaService, dataHoraCurta } from '../../services/VagaService';

export function TelaCandidatos({ route, navigation }: any) {
  const { styles, palette } = useTheme();
  const [vagas, setVagas] = useState<any[]>([]);
  const [vagaId, setVagaId] = useState<number | null>(route?.params?.vagaId ?? null);
  const [candidatos, setCandidatos] = useState<any[]>([]);
  const [resumo, setResumo] = useState<any>(null);
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoCandidatos, setCarregandoCandidatos] = useState(false);
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [acaoId, setAcaoId] = useState<string>('');

  const carregarCandidatos = useCallback(async (id: number) => {
    setCarregandoCandidatos(true); setErro('');
    try {
      const [lista, res] = await Promise.all([
        VagaService.candidatosDaVaga(id),
        VagaService.resumoSelecao(id),
      ]);
      setCandidatos(lista);
      setResumo(res);
      setSelecionados([]);
    } catch (e: any) {
      setErro(e?.message || 'Erro ao carregar candidatos');
      setCandidatos([]); setResumo(null);
    } finally { setCarregandoCandidatos(false); }
  }, []);

  const carregarVagas = useCallback(async () => {
    setCarregando(true); setErro('');
    try {
      const lista = await VagaService.minhas();
      setVagas(lista);
      setVagaId((atual) => atual ?? (lista.length ? lista[0].id : null));
    } catch (e: any) { setErro(e?.message || 'Erro ao carregar vagas'); }
    finally { setCarregando(false); }
  }, []);

  useEffect(() => { carregarVagas(); }, [carregarVagas]);
  useEffect(() => { if (vagaId) carregarCandidatos(vagaId); }, [vagaId, carregarCandidatos]);

  const alternar = (id: number) =>
    setSelecionados((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  const selecionarEmLote = async () => {
    if (!vagaId || !selecionados.length) return;
    setAcaoId('lote'); setErro(''); setMsg('');
    try {
      await VagaService.selecionarEmLote(vagaId, selecionados);
      setMsg('Candidatos selecionados! Eles têm o prazo do resumo para confirmar.');
      await carregarCandidatos(vagaId);
    } catch (e: any) { setErro(e?.message || 'Erro ao selecionar candidatos'); }
    finally { setAcaoId(''); }
  };

  const mudarStatus = async (id: number, status: 'ACEITA' | 'RECUSADA') => {
    setAcaoId(`status-${id}`); setErro(''); setMsg('');
    try {
      await VagaService.statusCandidatura(id, status);
      setMsg(status === 'ACEITA' ? 'Candidatura aceita — trampo gerado.' : 'Candidatura recusada.');
      if (vagaId) await carregarCandidatos(vagaId);
    } catch (e: any) { setErro(e?.message || 'Erro ao atualizar candidatura'); }
    finally { setAcaoId(''); }
  };

  const ordenados = [...candidatos].sort((a: any, b: any) => (b.match_vaga ?? 0) - (a.match_vaga ?? 0));

  return (
    <TelaBase titulo="Candidatos" subtitulo="Selecione uma vaga para ver os candidatos"
      navigation={navigation} voltar
      atualizando={carregando || carregandoCandidatos}
      onAtualizar={() => { carregarVagas(); if (vagaId) carregarCandidatos(vagaId); }}>
      <ErrorBox msg={erro} />
      <SuccessBox msg={msg} />
      <Text style={styles.label}>Vaga</Text>
      {carregando ? <Text style={styles.bodySmall}>Carregando vagas...</Text>
        : vagas.length === 0 ? (
          <View style={styles.cardSmall}>
            <Text style={styles.body}>Nenhuma vaga publicada.</Text>
            <View style={{ marginTop: 12 }}>
              <AppButton title="Publicar vaga" onPress={() => navigation.navigate('Publicar')} />
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {vagas.map((v: any) => (
              <TouchableOpacity key={String(v.id)} accessibilityRole="button"
                accessibilityLabel={`Candidatos de ${v.titulo || `vaga ${v.id}`}`}
                onPress={() => setVagaId(v.id)}
                style={Number(vagaId) === Number(v.id) ? styles.chipAtivo : styles.chip}>
                <Text style={Number(vagaId) === Number(v.id) ? styles.chipTextAtivo : styles.chipText}>
                  {v.titulo || `Vaga #${v.id}`}{v.cidade_nome ? ` • ${v.cidade_nome}` : ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

      {resumo ? (
        <View style={styles.cardHighlight}>
          <Text style={[styles.body, { fontWeight: '900' }]}>
            {resumo.quantidade_vagas} vaga(s) • {resumo.preenchidas} preenchida(s) • {resumo.restantes} restante(s) • fila: {resumo.lista_espera}
          </Text>
          <Text style={styles.caption}>
            Prazo do freela confirmar a seleção: {resumo.prazo_confirmacao_horas}h. Quem não confirmar, perde a vaga para o próximo da fila.
          </Text>
          {selecionados.length > 0 ? (
            <View style={{ marginTop: 12 }}>
              <AppButton
                title={`Selecionar ${selecionados.length} candidato${selecionados.length > 1 ? 's' : ''}`}
                loading={acaoId === 'lote'}
                disabled={selecionados.length > Number(resumo.restantes ?? 0)}
                onPress={selecionarEmLote} />
              {selecionados.length > Number(resumo.restantes ?? 0) ? (
                <Text style={[styles.caption, { marginTop: 6 }]}>
                  Só restam {resumo.restantes} vaga(s). Desmarque {selecionados.length - Number(resumo.restantes)}.
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {carregandoCandidatos ? <Text style={styles.bodySmall}>Carregando candidatos...</Text>
        : vagas.length > 0 && ordenados.length === 0 ? (
          <View style={styles.cardSmall}><Text style={styles.body}>Nenhum candidato nesta vaga ainda.</Text></View>
        ) : ordenados.map((c: any) => {
          const u = c.freela || c.usuario || c || {};
          const exp = c.experiencia_funcao || {};
          const st = String(c.status || '').toUpperCase();
          const elegivel = st === 'PENDENTE' || st === 'LISTA_ESPERA';
          const usuarioId = Number(u.id ?? c.freela_id ?? c.usuario_id);
          return (
            <View key={String(c.id)} style={styles.card}>
              <TouchableOpacity accessibilityRole="button"
                accessibilityLabel={`Perfil de ${u.nome_completo || u.nome || 'candidato'}`}
                onPress={() => usuarioId && navigation.navigate('PerfilFreela', { usuarioId })}>
                <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                  <Text style={[styles.body, { fontWeight: '900', flex: 1 }]}>
                    {u.nome_completo || u.nome || `Freela #${c.freela_id || c.usuario_id}`}
                  </Text>
                  {c.match_vaga != null ? (
                    <View style={styles.badge}><Text style={styles.badgeText}>Match {c.match_vaga}%</Text></View>
                  ) : null}
                </View>
                <Text style={[styles.bodySmall, { marginTop: 6 }]}>
                  Avaliação geral: {u.media_avaliacao || c.media_avaliacao || '—'}
                  {c.total_avaliacoes ? ` (${c.total_avaliacoes} avaliações)` : ''}
                </Text>
                {!!(u.endereco_ativo_bairro || u.bairro || u.endereco_ativo_cidade) && (
                  <Text style={styles.bodySmall}>
                    {[u.endereco_ativo_bairro || u.bairro, u.endereco_ativo_cidade].filter(Boolean).join(' - ')}
                  </Text>
                )}
                <Text style={[styles.bodySmall, { marginTop: 6 }]}>
                  Na função{c.funcao_vaga ? ` (${c.funcao_vaga})` : ''}: {exp.trampos_comprovados > 0
                    ? `${exp.trampos_comprovados} trampos comprovados no app`
                    : 'sem trampos comprovados'}
                  {exp.media_funcao ? ` • nota ${exp.media_funcao} nessa função` : ''}
                </Text>
                {c.historico_app ? (
                  <Text style={styles.bodySmall}>
                    No app: {c.historico_app.trampos_concluidos} trampos concluídos • {c.historico_app.candidaturas_canceladas} cancelamentos
                  </Text>
                ) : null}
                {!!c.mensagem && <Text style={[styles.bodySmall, { marginTop: 6 }]}>“{c.mensagem}”</Text>}
                <Text style={[styles.caption, { marginTop: 6 }]}>Status: {c.status} • toque para ver o perfil</Text>
              </TouchableOpacity>

              {st === 'SELECIONADO' ? (
                <View style={[styles.badge, { marginTop: 10 }]}>
                  <Text style={styles.badgeText}>Selecionado — confirmar até {dataHoraCurta(c.prazo_resposta_ate)}</Text>
                </View>
              ) : st === 'LISTA_ESPERA' ? (
                <View style={[styles.badge, { marginTop: 10 }]}>
                  <Text style={styles.badgeText}>Lista de espera — posição {c.posicao_lista_espera ?? '—'}</Text>
                </View>
              ) : st === 'ACEITA' ? (
                <View style={[styles.badge, { marginTop: 10 }]}><Text style={styles.badgeText}>Aceita — trampo gerado</Text></View>
              ) : st === 'RECUSADA' ? (
                <View style={[styles.badge, { marginTop: 10 }]}>
                  <Text style={styles.badgeText}>Recusada{c.motivo_recusa ? ` • ${c.motivo_recusa}` : ''}</Text>
                </View>
              ) : null}

              {elegivel ? (
                <View style={{ marginTop: 12, gap: 8 }}>
                  <TouchableOpacity style={[styles.linha, { alignSelf: 'flex-start' }]}
                    accessibilityRole="checkbox" accessibilityState={{ checked: selecionados.includes(c.id) }}
                    accessibilityLabel="Selecionar para seleção em lote"
                    onPress={() => alternar(c.id)}>
                    <Icone nome={selecionados.includes(c.id) ? 'check-square' : 'square'} tamanho={22}
                      cor={selecionados.includes(c.id) ? palette.link : palette.text} />
                    <Text style={[styles.bodySmall, { fontWeight: '900' }]}>Selecionar</Text>
                  </TouchableOpacity>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <AppButton title="Aceitar direto" loading={acaoId === `status-${c.id}`}
                        onPress={() => mudarStatus(c.id, 'ACEITA')} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppButton title="Recusar" variant="danger" disabled={acaoId === `status-${c.id}`}
                        onPress={() => mudarStatus(c.id, 'RECUSADA')} />
                    </View>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}
    </TelaBase>
  );
}
