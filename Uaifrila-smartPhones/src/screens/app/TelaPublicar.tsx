// Publicar/editar vaga — wizard igual à TelaCadastroVaga web:
// categoria/função, template opcional, dados, turnos, endereço da vaga
// (lista + cadastro novo no modal, igual ao web),
// cálculo no backend (POST /api/vagas/calcular) e revisão.
// Variáveis (valor mínimo, comissão, antecedência) vêm da API,
// sem valor fixo inventado. Edição quando route.params.vaga existe.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { BarraInferior, TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { formatarReais, mascaraMoeda } from '../../services/api';
import {
  TurnoVaga, VagaService, turnoHoraFim, turnoHoraInicio,
  turnoValorServico, turnoValorTransporte,
} from '../../services/VagaService';
import { CampoData, CampoHora, dataBR } from '../../components/SeletorDataHora';
import { ModalEnderecosVaga, enderecoTexto } from '../../components/FormularioEndereco';

const ETAPAS = ['O que é a vaga', 'Dias e turnos', 'Endereço e valores', 'Revisão'];

function numeroBR(s: string): number {
  const n = Number(String(s).replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}
function textoBR(n: any): string {
  const v = Number(n);
  return Number.isFinite(v) ? v.toFixed(2).replace('.', ',') : '';
}
type TurnoForm = { data: string; hora_inicio: string; hora_fim: string; valor_servico: string; valor_transporte: string };
const turnoVazio = (): TurnoForm => ({ data: '', hora_inicio: '', hora_fim: '', valor_servico: '', valor_transporte: '' });

export function TelaPublicar({ route, navigation }: any) {
  const { styles, palette } = useTheme();
  const vagaEdicao = route?.params?.vaga ?? null;
  const editando = !!vagaEdicao?.id;

  const [etapa, setEtapa] = useState(0);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [publicando, setPublicando] = useState(false);
  const [calculando, setCalculando] = useState(false);

  const [categorias, setCategorias] = useState<any[]>([]);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [funcaoId, setFuncaoId] = useState<number | null>(
    vagaEdicao?.funcao_id ? Number(vagaEdicao.funcao_id) : null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [titulo, setTitulo] = useState(vagaEdicao?.titulo || '');
  const [descricao, setDescricao] = useState(vagaEdicao?.descricao || '');
  const [quantidade, setQuantidade] = useState(String(vagaEdicao?.quantidade_vagas ?? 1));
  const [prazo, setPrazo] = useState(
    vagaEdicao?.data_limite_candidatura ? String(vagaEdicao.data_limite_candidatura).slice(0, 10) : '');
  const [turnos, setTurnos] = useState<TurnoForm[]>([turnoVazio()]);
  const [endereco, setEndereco] = useState<any>(null);
  const [enderecos, setEnderecos] = useState<any[]>([]);
  const [semEndereco, setSemEndereco] = useState(false);
  const [modalEnderecos, setModalEnderecos] = useState(false);
  const [enderecosCarregados, setEnderecosCarregados] = useState(false);
  const [taxas, setTaxas] = useState<{ valor_minimo_vaga: number; comissao_percentual: number } | null>(null);
  const [antecedencia, setAntecedencia] = useState<number | null>(null);
  const [calculo, setCalculo] = useState<any>(null);

  const funcoes = useMemo(() => {
    const cat = categorias.find((c: any) => Number(c.id) === Number(categoriaId));
    return cat?.funcoes || [];
  }, [categorias, categoriaId]);
  // Templates da categoria selecionada (vaga_templates liga na funcao):
  // sem funcao escolhida, lista os de todas as funcoes da categoria;
  // com funcao, estreita para os dela.
  const templatesDaFuncao = funcaoId
    ? templates.filter((t: any) => Number(t.funcao_id) === Number(funcaoId))
    : categoriaId
      ? templates.filter((t: any) => funcoes.some((f: any) => Number(f.id) === Number(t.funcao_id)))
      : [];

  const turnosValidos: TurnoVaga[] = useMemo(() => turnos
    .filter((t) => t.data && t.hora_inicio && t.hora_fim)
    .map((t) => ({
      data: t.data, hora_inicio: t.hora_inicio, hora_fim: t.hora_fim,
      valor_servico: numeroBR(t.valor_servico) || 0,
      valor_transporte: numeroBR(t.valor_transporte) || 0,
    }))
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1
      : a.hora_inicio < b.hora_inicio ? -1 : 1)), [turnos]);
  const valorTotalTurnos = turnosValidos.reduce((s, t) => s + t.valor_servico, 0);
  const transporteTotal = turnosValidos.reduce((s, t) => s + t.valor_transporte, 0);
  const inicioWall = turnosValidos.length ? `${turnosValidos[0].data}T${turnosValidos[0].hora_inicio}` : '';
  const fimWall = useMemo(() => {
    if (!turnosValidos.length) return '';
    const u = turnosValidos[turnosValidos.length - 1];
    let d = u.data;
    if (u.hora_fim <= u.hora_inicio) {
      const dt = new Date(`${d}T00:00:00Z`); dt.setUTCDate(dt.getUTCDate() + 1);
      d = dt.toISOString().slice(0, 10);
    }
    return `${d}T${u.hora_fim}`;
  }, [turnosValidos]);

  const carregar = useCallback(async () => {
    setCarregando(true); setErro(''); setSucesso('');
    const falhas: string[] = [];
    const [rc, rt, re, rv1, rv2, rv3] = await Promise.allSettled([
      VagaService.categoriasComFuncoes(),
      VagaService.templates(),
      VagaService.meusEnderecos(),
      VagaService.variavelNumero('VALOR_MINIMO_VAGA'),
      VagaService.variavelNumero('COMISSAO_PLATAFORMA_PERCENTUAL'),
      VagaService.variavelNumero('VAGA_ANTECEDENCIA_MINUTOS'),
    ]);
    if (rc.status === 'fulfilled') {
      setCategorias(rc.value);
      if (funcaoId) {
        const cat = rc.value.find((c: any) => (c.funcoes || []).some((f: any) => Number(f.id) === Number(funcaoId)));
        if (cat) setCategoriaId(Number(cat.id));
      }
    } else falhas.push(`categorias: ${(rc.reason as any)?.message || 'erro'}`);
    if (rt.status === 'fulfilled') setTemplates(rt.value);
    else falhas.push(`templates: ${(rt.reason as any)?.message || 'erro'}`);
    if (re.status === 'fulfilled') {
      const lista = re.value;
      setEnderecos(lista);
      setEnderecosCarregados(true);
      // Pre-seleciona o endereco atual da vaga (edicao); senao o ativo.
      const atual = editando && vagaEdicao?.endereco_id
        ? lista.find((e: any) => Number(e.id) === Number(vagaEdicao.endereco_id)) : null;
      const escolhido = atual || lista.find((e: any) => e.ativo) || lista[0] || null;
      setEndereco(escolhido);
      setSemEndereco(!escolhido);
    } else falhas.push(`endereços: ${(re.reason as any)?.message || 'erro'}`);
    if (rv1.status === 'fulfilled' && rv2.status === 'fulfilled') {
      setTaxas({ valor_minimo_vaga: rv1.value, comissao_percentual: rv2.value });
    } else falhas.push('variáveis de valor/comissão');
    if (rv3.status === 'fulfilled' && rv3.value > 0) setAntecedencia(rv3.value);
    else falhas.push('variável de antecedência');
    if (editando) {
      try {
        const lista = await VagaService.turnosDaVaga(Number(vagaEdicao.id));
        if (lista.length) {
          setTurnos(lista.map((x: any) => ({
            data: String(x.data).slice(0, 10),
            hora_inicio: String(turnoHoraInicio(x) ?? '').slice(0, 5),
            hora_fim: String(turnoHoraFim(x) ?? '').slice(0, 5),
            valor_servico: textoBR(turnoValorServico(x)),
            valor_transporte: textoBR(turnoValorTransporte(x)),
          })));
        }
      } catch (e: any) { falhas.push(`turnos da vaga: ${e?.message || 'erro'}`); }
    }
    if (falhas.length) setErro(`Não foi possível carregar ${falhas.join(' · ')}`);
    setCarregando(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editando]);
  useEffect(() => { carregar(); }, [carregar]);
  const primeiraVez = useRef(true);
  useFocusEffect(useCallback(() => {
    if (primeiraVez.current) { primeiraVez.current = false; return; }
    setSucesso(''); setErro('');
  }, []));

  // Cálculo no backend, igual ao web (debounce simples).
  useEffect(() => {
    if (!inicioWall || !fimWall || valorTotalTurnos <= 0) { setCalculo(null); return; }
    const timer = setTimeout(async () => {
      setCalculando(true);
      try {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
        setCalculo(await VagaService.calcular({
          valor_servico: valorTotalTurnos, valor_transporte: transporteTotal,
          data_inicio_local: inicioWall, data_fim_local: fimWall, timezone,
        }));
      } catch (e: any) {
        setCalculo(null);
        setErro(e?.message || 'Não foi possível calcular os valores');
      } finally { setCalculando(false); }
    }, 500);
    return () => clearTimeout(timer);
  }, [inicioWall, fimWall, valorTotalTurnos, transporteTotal]);

  // Novo endereço cadastrado no modal: recarrega a lista e já seleciona
  // ele para a vaga, sem perder o que já foi preenchido no wizard.
  const novoEnderecoSalvo = async (salvo: any) => {
    setModalEnderecos(false); setErro('');
    try {
      const lista = await VagaService.meusEnderecos();
      setEnderecos(lista);
      setEnderecosCarregados(true);
      const novo = lista.find((e: any) => Number(e.id) === Number(salvo?.id)) || salvo;
      setEndereco(novo);
      setSemEndereco(false);
      setSucesso('Endereço cadastrado e selecionado para a vaga.');
    } catch (e: any) {
      if (salvo?.id) { setEndereco(salvo); setSemEndereco(false); }
      setErro(e?.message || 'Endereço salvo, mas não foi possível recarregar a lista');
    }
  };

  const aplicarTemplate = (tpl: any) => {
    const fid = Number(tpl.funcao_id) || null;
    if (fid) {
      const cat = categorias.find((c: any) => (c.funcoes || []).some((f: any) => Number(f.id) === fid));
      if (cat) setCategoriaId(Number(cat.id));
      setFuncaoId(fid);
    }
    if (tpl.titulo) setTitulo(tpl.titulo);
    if (tpl.descricao) setDescricao(tpl.descricao);
    setSucesso(`Template "${tpl.nome}" aplicado. Defina os dias e turnos e publique.`);
  };

  const validarEtapa = (n: number): string | null => {
    if (n === 0) {
      if (!categoriaId) return 'Selecione a categoria';
      if (!funcaoId) return 'Selecione a função';
      if (titulo.trim().length < 5) return 'Título mínimo de 5 caracteres';
      if (descricao.trim().length < 10) return 'Descrição mínima de 10 caracteres';
      const q = Number(quantidade);
      if (!q || q < 1 || q > 20) return 'Quantidade de pessoas deve ser entre 1 e 20';
      if (prazo && !/^\d{4}-\d{2}-\d{2}$/.test(prazo)) return 'Prazo no formato AAAA-MM-DD';
      if (prazo && new Date(`${prazo}T23:59:59`).getTime() < Date.now()) return 'Prazo para candidatar deve ser no futuro';
      return null;
    }
    if (n === 1) {
      if (!turnosValidos.length) return 'Defina ao menos um turno (data, início e fim)';
      if (turnos.some((t) => (t.data || t.hora_inicio || t.hora_fim) &&
        !(/^\d{4}-\d{2}-\d{2}$/.test(t.data) && /^\d{2}:\d{2}$/.test(t.hora_inicio) && /^\d{2}:\d{2}$/.test(t.hora_fim)))) {
        return 'Turno com data/hora fora do formato (AAAA-MM-DD e HH:MM)';
      }
      if (turnosValidos.some((t) => !(t.valor_servico > 0))) return 'Todo turno precisa de valor do serviço maior que R$ 0';
      if (antecedencia === null) return 'Variáveis da vaga ainda não carregadas';
      if (!editando && inicioWall) {
        const limite = new Date(); limite.setMinutes(limite.getMinutes() + antecedencia);
        if (new Date(inicioWall) < limite) return `Entrada deve ser depois de agora + ${antecedencia} min`;
      }
      return null;
    }
    if (n === 2) {
      if (!endereco?.id) return 'Selecione o endereço da vaga (toque em Trocar endereço para escolher ou cadastrar)';
      if (valorTotalTurnos <= 0) return 'Valor do serviço deve ser maior que R$ 0';
      if (calculo && !calculo.valor_minimo_valido) {
        return calculo.mensagem_validacao
          || (taxas ? `Valor mínimo ${formatarReais(taxas.valor_minimo_vaga)}` : 'Valor mínimo não carregado');
      }
      return null;
    }
    return validarEtapa(0) || validarEtapa(1) || validarEtapa(2);
  };

  const avancar = () => {
    const e = validarEtapa(etapa);
    if (e) { setErro(e); return; }
    setErro(''); setSucesso(''); setEtapa((s) => Math.min(s + 1, 3));
  };

  const publicar = async () => {
    const e = validarEtapa(3);
    if (e) { setErro(e); return; }
    setPublicando(true); setErro(''); setSucesso('');
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
      const payload = {
        titulo: titulo.trim(), descricao: descricao.trim(), funcaoId: Number(funcaoId),
        valor_servico: valorTotalTurnos, valor_transporte: transporteTotal,
        data_inicio_local: inicioWall, data_fim_local: fimWall, timezone,
        quantidade_vagas: Number(quantidade) || 1,
        data_limite_candidatura: prazo ? new Date(`${prazo}T23:59:59`).toISOString() : null,
        endereco_id: endereco.id, turnos: turnosValidos,
      };
      if (editando) {
        await VagaService.atualizar(Number(vagaEdicao.id), payload);
        setSucesso(`Vaga #${vagaEdicao.id} atualizada!`);
      } else {
        const data: any = await VagaService.publicar(payload);
        setSucesso(`Vaga publicada!${data?.calculo ? ` Freela recebe ${formatarReais(data.calculo.freela_recebe_liquido)}` : ''}`);
        // A aba continua montada: limpa o formulario para a proxima
        // vaga comecar do zero (endereco selecionado e mantido).
        setCategoriaId(null); setFuncaoId(null);
        setTitulo(''); setDescricao(''); setQuantidade('1'); setPrazo('');
        setTurnos([turnoVazio()]); setCalculo(null); setEtapa(0);
      }
      navigation.navigate('Trampos');
    } catch (err: any) { setErro(err?.message || 'Erro ao publicar vaga'); }
    finally { setPublicando(false); }
  };

  const campo = (label: string, valor: string, onChange: (t: string) => void,
    extra: any = {}) => (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} value={valor} onChangeText={onChange}
        placeholderTextColor={palette.placeholder} accessibilityLabel={label} {...extra} />
    </View>
  );

  const rodape = (
    <BarraInferior comTabBar>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {etapa > 0 ? (
          <View style={{ flex: 1 }}>
            <AppButton title="Voltar" variant="secondary"
              onPress={() => { setErro(''); setSucesso(''); setEtapa((s) => Math.max(s - 1, 0)); }} />
          </View>
        ) : null}
        <View style={{ flex: 2 }}>
          {etapa < 3
            ? <AppButton title="Continuar" onPress={avancar} />
            : <AppButton title={editando ? 'Atualizar vaga' : 'Publicar vaga'}
                loading={publicando} onPress={publicar} />}
        </View>
      </View>
    </BarraInferior>
  );

  return (
    <TelaBase titulo={editando ? `Editar vaga #${vagaEdicao.id}` : 'Nova vaga'}
      subtitulo={`Etapa ${etapa + 1} de 4 — ${ETAPAS[etapa]}${calculando ? ' • calculando...' : ''}`}
      atualizando={carregando} onAtualizar={carregar} rodape={rodape}>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
        {ETAPAS.map((nome, i) => (
          <View key={nome} style={{
            flex: 1, height: 6, borderWidth: 1, borderColor: palette.border,
            backgroundColor: i <= etapa ? palette.accent : palette.card,
          }} />
        ))}
      </View>
      <ErrorBox msg={erro} />
      <SuccessBox msg={sucesso} />
      {carregando ? <View style={styles.card}><Text style={styles.body}>Carregando...</Text></View> : null}

      {etapa === 0 ? (
        <View>
          <Text style={styles.label}>Categoria</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {categorias.map((c: any) => (
              <TouchableOpacity key={String(c.id)} accessibilityRole="button"
                accessibilityLabel={`Categoria ${c.nome}`}
                onPress={() => { setCategoriaId(Number(c.id)); setFuncaoId(null); }}
                style={Number(categoriaId) === Number(c.id) ? styles.chipAtivo : styles.chip}>
                <Text style={Number(categoriaId) === Number(c.id) ? styles.chipTextAtivo : styles.chipText}>{c.nome}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {categoriaId ? (
            <>
              <Text style={styles.label}>Função</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {funcoes.map((f: any) => (
                  <TouchableOpacity key={String(f.id)} accessibilityRole="button"
                    accessibilityLabel={`Função ${f.nome}`}
                    onPress={() => setFuncaoId(Number(f.id))}
                    style={Number(funcaoId) === Number(f.id) ? styles.chipAtivo : styles.chip}>
                    <Text style={Number(funcaoId) === Number(f.id) ? styles.chipTextAtivo : styles.chipText}>{f.nome}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
          {templatesDaFuncao.length > 0 ? (
            <>
              <Text style={styles.label}>Template (opcional)</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {templatesDaFuncao.map((t: any) => (
                  <TouchableOpacity key={String(t.id)} accessibilityRole="button"
                    accessibilityLabel={`Aplicar template ${t.nome}`}
                    onPress={() => aplicarTemplate(t)} style={styles.chip}>
                    <Text style={styles.chipText}>{t.nome}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
          {campo('Título', titulo, setTitulo, { placeholder: 'Ex.: Garçom para evento sábado' })}
          <Text style={styles.label}>Descrição</Text>
          <TextInput style={styles.textarea} value={descricao} onChangeText={setDescricao}
            multiline placeholder="O que a pessoa vai fazer, requisitos, uniforme..."
            placeholderTextColor={palette.placeholder} accessibilityLabel="Descrição" />
          {campo('Quantidade de pessoas', quantidade, setQuantidade, { keyboardType: 'number-pad' })}
          <CampoData label="Prazo para candidatar (opcional)" valor={prazo}
            onChange={setPrazo} opcional />
        </View>
      ) : null}

      {etapa === 1 ? (
        <View>
          {antecedencia !== null ? (
            <Text style={[styles.caption, { marginBottom: 10 }]}>
              A entrada precisa ser pelo menos {antecedencia} min depois de agora.
            </Text>
          ) : null}
          {turnos.map((t, i) => (
            <View key={i} style={styles.card}>
              <View style={[styles.linha, { justifyContent: 'space-between' }]}>
                <Text style={[styles.body, { fontWeight: '900' }]}>Turno {i + 1}</Text>
                {turnos.length > 1 ? (
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remover turno ${i + 1}`}
                    onPress={() => setTurnos((p) => p.filter((_, x) => x !== i))}>
                    <Icone nome="trash-2" tamanho={20} cor={palette.danger} />
                  </TouchableOpacity>
                ) : null}
              </View>
              <CampoData label="Data do turno" valor={t.data} permitirPassado={editando}
                onChange={(v) => setTurnos((p) => p.map((x, xi) => xi === i ? { ...x, data: v } : x))} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <CampoHora label="Hora de início" valor={t.hora_inicio}
                    onChange={(v) => setTurnos((p) => p.map((x, xi) => xi === i ? { ...x, hora_inicio: v } : x))} />
                </View>
                <View style={{ flex: 1 }}>
                  <CampoHora label="Hora de fim" valor={t.hora_fim}
                    onChange={(v) => setTurnos((p) => p.map((x, xi) => xi === i ? { ...x, hora_fim: v } : x))} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  {campo('Serviço (R$)', t.valor_servico,
                    (v) => setTurnos((p) => p.map((x, xi) => xi === i ? { ...x, valor_servico: mascaraMoeda(v) } : x)),
                    { placeholder: '0,00', keyboardType: 'number-pad' })}
                </View>
                <View style={{ flex: 1 }}>
                  {campo('Transporte (R$)', t.valor_transporte,
                    (v) => setTurnos((p) => p.map((x, xi) => xi === i ? { ...x, valor_transporte: mascaraMoeda(v) } : x)),
                    { placeholder: '0,00', keyboardType: 'number-pad' })}
                </View>
              </View>
            </View>
          ))}
          <AppButton title="Adicionar turno" variant="secondary"
            onPress={() => setTurnos((p) => [...p, turnoVazio()])} />
          <Text style={[styles.body, { fontWeight: '900', marginTop: 14 }]}>
            Total dos turnos: {formatarReais(valorTotalTurnos + transporteTotal)}
            {' '}(serviço {formatarReais(valorTotalTurnos)} + transporte {formatarReais(transporteTotal)})
          </Text>
        </View>
      ) : null}

      {etapa === 2 ? (
        <View>
          <View style={styles.card}>
            <Text style={styles.label}>Endereço da vaga</Text>
            {endereco?.id ? (
              <TouchableOpacity accessibilityRole="button"
                accessibilityLabel={`Endereço selecionado ${endereco.apelido || ''} ${enderecoTexto(endereco)}. Toque para trocar`}
                onPress={() => setModalEnderecos(true)}
                style={{
                  borderWidth: 2, borderColor: palette.border,
                  backgroundColor: palette.accent, padding: 12, marginBottom: 12,
                }}>
                <Text style={[styles.bodySmall, { fontWeight: '900', color: '#000000' }]}>
                  {endereco.apelido || 'Endereço'}{endereco.ativo ? ' • ativo' : ''} • selecionado
                </Text>
                <Text style={[styles.bodySmall, { color: '#000000' }]}>{enderecoTexto(endereco)}</Text>
              </TouchableOpacity>
            ) : semEndereco ? (
              <Text style={[styles.bodySmall, { marginBottom: 12 }]}>
                Você ainda não tem endereço cadastrado. Cadastre um para publicar a vaga.
              </Text>
            ) : (
              <Text style={[styles.bodySmall, { marginBottom: 12 }]}>Carregando endereços...</Text>
            )}
            <AppButton
              title={endereco?.id ? 'Trocar endereço' : 'Cadastrar endereço'}
              variant="warning"
              onPress={() => setModalEnderecos(true)} />
          </View>
          <View style={styles.card}>
            <Text style={styles.label}>Valores</Text>
            <Text style={styles.bodySmall}>Serviço (turnos): {formatarReais(valorTotalTurnos)}</Text>
            <Text style={styles.bodySmall}>Transporte (turnos): {formatarReais(transporteTotal)}</Text>
            {taxas ? (
              <Text style={styles.caption}>
                Valor mínimo da vaga: {formatarReais(taxas.valor_minimo_vaga)} • Comissão da plataforma: {taxas.comissao_percentual}%
              </Text>
            ) : null}
            {calculando ? <Text style={styles.bodySmall}>Calculando no servidor...</Text> : null}
            {calculo ? (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.bodySmall}>Freela recebe: {formatarReais(calculo.freela_recebe_liquido)}</Text>
                <Text style={styles.bodySmall}>Você paga no Pix: {formatarReais(calculo.total_pix)}</Text>
                <Text style={styles.bodySmall}>Você paga no cartão: {formatarReais(calculo.total_cartao)}</Text>
                {!calculo.valor_minimo_valido ? (
                  <Text style={[styles.bodySmall, { fontWeight: '900', marginTop: 6 }]}>
                    {calculo.mensagem_validacao || 'Valor abaixo do mínimo'}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {etapa === 3 ? (
        <View style={styles.card}>
          <Text style={styles.label}>Revisão</Text>
          <Text style={[styles.body, { fontWeight: '900' }]}>{titulo}</Text>
          <Text style={[styles.bodySmall, { marginTop: 6 }]}>{descricao}</Text>
          <Text style={[styles.bodySmall, { marginTop: 10 }]}>
            {quantidade} pessoa(s){prazo ? ` • candidatar até ${dataBR(prazo)}` : ''}
          </Text>
          {turnosValidos.map((t, i) => (
            <Text key={i} style={styles.bodySmall}>
              {dataBR(t.data)} • {t.hora_inicio}–{t.hora_fim} • {formatarReais(t.valor_servico + t.valor_transporte)}
            </Text>
          ))}
          <Text style={[styles.bodySmall, { marginTop: 10 }]}>
            Endereço: {enderecoTexto(endereco)}
          </Text>
          <Text style={[styles.body, { fontWeight: '900', marginTop: 10 }]}>
            Total: {formatarReais(valorTotalTurnos + transporteTotal)}
          </Text>
          {calculo ? (
            <Text style={styles.bodySmall}>
              Freela recebe {formatarReais(calculo.freela_recebe_liquido)} • Pix {formatarReais(calculo.total_pix)} • Cartão {formatarReais(calculo.total_cartao)}
            </Text>
          ) : null}
        </View>
      ) : null}
      <ModalEnderecosVaga
        visivel={modalEnderecos}
        enderecos={enderecos}
        selecionadoId={endereco?.id ?? null}
        primeiroEndereco={enderecosCarregados && enderecos.length === 0}
        onSelecionar={(e) => { setEndereco(e); setSemEndereco(false); setModalEnderecos(false); }}
        onFechar={() => setModalEnderecos(false)}
        onNovoSalvo={novoEnderecoSalvo} />
    </TelaBase>
  );
}
