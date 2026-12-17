import React, { useState, useEffect } from 'react';
import { useUaiFrilaStyles } from '../../styles/uaifrila.styles';
import { WizardIndicador, WizardNavegacao } from '../WizardEtapas';
import { apiFetch, apiGetPublic } from '../../utils/Api';
import EtapaVagaDados from './EtapaVagaDados';
import EtapaVagaAgenda from './EtapaVagaAgenda';
import EtapaVagaEnderecoValores from './EtapaVagaEnderecoValores';
import EtapaVagaRevisao from './EtapaVagaRevisao';
import type { VagaForm, CalculoBackend } from './Types';
import { listarCategoriasComFuncoes } from '../../services/FuncoesService'; // Categorias com funcoes (GET /api/categorias-funcao/com-funcoes).
import { VariavelService } from '../../services/VariavelService';
import { VARIAVEIS } from '../../config/VariaveisSistema';
import type { Turno } from '../TelaAgendaVaga';

// ORQUESTRADOR da vaga: guarda TODO o estado, valida cada etapa e so
// salva na ultima (POST / PUT /api/vagas). As etapas sao arquivos
// separados em ./vaga/ e so recebem props - nenhuma etapa salva sozinha.
// Etapa 2 e a propria TelaAgendaVaga (ver vaga/EtapaVagaAgenda.tsx).
function utcParaInputLocal(utc: string): string {
  if (!utc) return '';
  try { const d = new Date(utc); const pad = (n: number) => n.toString().padStart(2, '0'); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; } catch { return ''; }
}

export default function TelaCadastroVaga(props: any) {
  const styles = useUaiFrilaStyles();
  const propsSetTelaAtiva = props.setTelaAtiva;
  const [form, setForm] = useState<VagaForm>({
    funcaoId: null, titulo: '', descricao: '', dataHoraInicio: '', dataHoraFim: '',
    valorServicoStr: '75,00', valorServicoNum: 75.00, valorTransporteStr: '15,00', valorTransporteNum: 15,
    enderecoId: null, enderecoAtivo: null, quantidadeVagas: 1, dataLimiteCandidatura: '',
  });
  // Sem valor fixo: taxas e antecedência só existem depois de virem da API.
  const [taxas, setTaxas] = useState<{ valor_minimo_vaga: number; comissao_percentual: number } | null>(null);
  const [antecedenciaMinutos, setAntecedenciaMinutos] = useState<number | null>(null);
  const [isEditando, setIsEditando] = useState(false);
  const [vagaEdicao, setVagaEdicao] = useState<any>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [calculoBackend, setCalculoBackend] = useState<CalculoBackend | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [carregandoEnderecoAtivo, setCarregandoEnderecoAtivo] = useState(true);
  const [funcoes, setFuncoes] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [carregandoCategorias, setCarregandoCategorias] = useState(true);
  const [etapa, setEtapa] = useState(0);
  const ETAPAS_VAGA = ['O que é a vaga', 'Dias e turnos', 'Endereço e valores', 'Revisão'];
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [carregandoFuncoes, setCarregandoFuncoes] = useState(true);
  const [templates, setTemplates] = useState<any[]>([]);
  const carregarTemplates = async () => {
    try { const d: any = await apiFetch('/api/vaga-templates'); const lista = d?.data || d || []; setTemplates(Array.isArray(lista) ? lista : []); } catch (e: any) { setErro(e?.message || 'Não foi possível carregar os templates de vaga'); }
  };
  const aplicarTemplate = (id: string) => {
    const tpl = templates.find((x: any) => String(x.id) === String(id));
    if (!tpl) return;
    const funcaoDoTpl = Number(tpl.funcao_id) || null;
    if (funcaoDoTpl) {
      const cat = categorias.find((c: any) => (c.funcoes || []).some((f: any) => Number(f.id) === funcaoDoTpl));
      if (cat) { setCategoriaId(Number(cat.id)); setFuncoes(cat.funcoes || []); }
    }
    setForm((f) => ({ ...f, funcaoId: funcaoDoTpl || f.funcaoId, titulo: tpl.titulo || f.titulo, descricao: tpl.descricao || f.descricao }));
    setSucesso(`Template "${tpl.nome}" aplicado. Defina os dias e turnos e publique.`);
  };
  // NOVO FLUXO: carrega CATEGORIAS com funcoes. A lista de funcoes do
  // formulario comeca VAZIA e so e preenchida quando o usuario escolhe
  // a categoria (aoTrocarCategoria). Retorna a lista achatada de funcoes
  // para o fluxo de EDICAO achar a funcao da vaga.
  const carregarFuncoes = async (): Promise<any[]> => {
    setCarregandoFuncoes(true); setCarregandoCategorias(true);
    try {
      const lista = await listarCategoriasComFuncoes();
      // A API devolve linhas planas de categorias_funcao + funcoes
      // (categoria_id/categoria_nome/funcao_id/funcao_nome); a tela
      // trabalha com categorias agrupadas e suas funcoes dentro.
      const mapa = new Map<number, any>();
      for (const linha of (Array.isArray(lista) ? lista : [])) {
        const categoriaId = Number(linha.categoria_id);
        if (!categoriaId) continue;
        if (!mapa.has(categoriaId)) {
          mapa.set(categoriaId, { id: categoriaId, nome: linha.categoria_nome, icone: linha.icone ?? null, funcoes: [] });
        }
        if (linha.funcao_id) {
          mapa.get(categoriaId).funcoes.push({ id: Number(linha.funcao_id), nome: linha.funcao_nome, categoria_id: categoriaId });
        }
      }
      const cats = Array.from(mapa.values());
      setCategorias(cats);
      setFuncoes([]);
      return cats.flatMap((c: any) => c.funcoes || []);
    } catch (e: any) { setErro('Nao foi possivel carregar as categorias. Tente recarregar a pagina.'); return []; }
    finally { setCarregandoFuncoes(false); setCarregandoCategorias(false); }
  };
  const aoTrocarCategoria = (id: number | null) => {
    setCategoriaId(id);
    const cat = categorias.find((c: any) => Number(c.id) === Number(id));
    setFuncoes(cat ? (cat.funcoes || []) : []);
    // Trocar a categoria limpa a funcao (a anterior era de outra categoria).
    // Titulo/descricao digitados sao mantidos.
    setForm((f: any) => ({ ...f, funcaoId: null }));
  };
  // Templates filtrados pela FUNCAO escolhida (vazio ate escolher a funcao).
  // Templates da categoria selecionada: vaga_templates liga na funcao,
  // entao entram os templates de todas as funcoes da categoria. Com a
  // funcao escolhida, a lista estreita para os templates dela.
  const templatesDaFuncao = form.funcaoId
    ? templates.filter((t: any) => Number(t.funcao_id) === Number(form.funcaoId))
    : categoriaId
      ? templates.filter((t: any) => funcoes.some((f: any) => Number(f.id) === Number(t.funcao_id)))
      : [];
  const carregarVariaveis = async () => {
    try {
      const variaveis = new VariavelService();
      const [valorMinimo, comissao, antecedencia] = await Promise.all([
        variaveis.buscarNumero(VARIAVEIS.VALOR_MINIMO_VAGA),
        variaveis.buscarComissaoPlataforma(),
        variaveis.buscarNumero(VARIAVEIS.VAGA_ANTECEDENCIA_MINUTOS),
      ]);
      if (!(antecedencia > 0)) throw new Error('VAGA_ANTECEDENCIA_MINUTOS deve ser maior que zero');
      setTaxas({ valor_minimo_vaga: valorMinimo, comissao_percentual: comissao });
      setAntecedenciaMinutos(antecedencia);
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível carregar as variáveis da vaga');
    }
  };
  // EDICAO: o objeto do mural NAO traz a lista de turnos nem o objeto
  // completo do endereco - so endereco_id + campos soltos. Por isso a edicao
  // busca os 2 na API: turnos em GET /api/vagas/:id/turnos e endereco em
  // GET /api/enderecos/:id. Sem isso, a etapa 3 caia no ativo do usuario e
  // a revisao mostrava "sem endereco".
  // EDICAO — fonte do endereco SEMPRE a vaga, nunca o endereco ativo do usuario:
  // 1) endereco_id que veio no objeto do mural (VagaService ja devolve o endereco DA VAGA)
  // 2) se nao veio, GET /api/enderecos-vaga/vaga/:id -> vinculo ativo -> endereco_id
  // 3) GET /api/enderecos/:id -> objeto completo do endereco DA VAGA
  // Se nenhuma fonte resolver, o formulario fica sem endereco e a validacao
  // trava ('Selecione um endereco') — NAO cai para o ativo do usuario.
  const carregarDadosEdicaoDaApi = async (vagaId: number, enderecoIdMural: number | null) => {
    try {
      const dTurnos: any = await apiFetch(`/api/vagas/${vagaId}/turnos`);
      const lista = dTurnos?.turnos || dTurnos?.data || dTurnos || [];
      if (Array.isArray(lista) && lista.length) {
        setTurnos(lista.map((x: any) => ({ data: String(x.data).slice(0, 10), hora_inicio: String(x.hora_inicio).slice(0, 5), hora_fim: String(x.hora_fim).slice(0, 5), valor_servico: Number(x.valor_servico || 0), valor_transporte: Number(x.valor_transporte || 0) })));
      }
    } catch (e: any) { setErro(`Não foi possível carregar os turnos da vaga: ${e?.message || 'erro'}`); }
    let enderecoId = enderecoIdMural;
    if (!enderecoId) {
      try {
        const dVinc: any = await apiFetch(`/api/enderecos-vaga/vaga/${vagaId}`);
        const vinc = dVinc?.data || dVinc?.enderecos || dVinc?.enderecos_vaga || dVinc || [];
        const primeiro = Array.isArray(vinc) ? vinc[0] : vinc;
        enderecoId = Number(primeiro?.endereco_id ?? primeiro?.enderecoId) || null;
      } catch (e: any) { setErro(`Não foi possível carregar o vínculo de endereço da vaga: ${e?.message || 'erro'}`); }
    }
    if (enderecoId) {
      try {
        const dEnd: any = await apiFetch(`/api/enderecos/${enderecoId}`);
        const end = dEnd?.data || dEnd?.endereco || dEnd || null;
        if (end?.id) setForm((f) => ({ ...f, enderecoId: end.id, enderecoAtivo: end }));
      } catch (e: any) { setErro(`Não foi possível carregar o endereço da vaga: ${e?.message || 'erro'}`); }
    }
  };
  const carregarEnderecoAtivoAutomatico = async () => {
    setCarregandoEnderecoAtivo(true);
    try {
      const data: any = await apiFetch('/api/enderecos/ativo');
      const end = data?.data ?? data?.endereco ?? null;
      if (end?.id) setForm(f => ({ ...f, enderecoId: end.id, enderecoAtivo: end }));
    } catch (e: any) { setErro(e?.message || 'Não foi possível carregar seu endereço ativo'); } finally { setCarregandoEnderecoAtivo(false); }
  };
  const turnosOrdenados = [...turnos].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.hora_inicio < b.hora_inicio ? -1 : 1));
  const valorTotalTurnos = turnosOrdenados.reduce((s, x) => s + (Number(x.valor_servico) || 0), 0);
  const inicioWall = turnosOrdenados.length ? `${turnosOrdenados[0].data}T${turnosOrdenados[0].hora_inicio}` : '';
  const fimWall = (() => {
    if (!turnosOrdenados.length) return '';
    const u = turnosOrdenados[turnosOrdenados.length - 1];
    let d = u.data;
    if (u.hora_fim <= u.hora_inicio) { const dt = new Date(`${d}T00:00:00Z`); dt.setUTCDate(dt.getUTCDate() + 1); d = dt.toISOString().slice(0, 10); }
    return `${d}T${u.hora_fim}`;
  })();
  const recalcularNoBackend = async () => {
    if (!inicioWall || !fimWall || valorTotalTurnos <= 0) { setCalculoBackend(null); return; }
    setCalculando(true);
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
      const data = await apiFetch('/api/vagas/calcular', { method: 'POST', body: JSON.stringify({ valor_servico: valorTotalTurnos, valor_transporte: turnos.reduce((s: number, x: any) => s + Number(x.valor_transporte || 0), 0), data_inicio_local: inicioWall, data_fim_local: fimWall, timezone }) });
      if (data.calculo) setCalculoBackend(data.calculo);
    } catch (e) { console.error('Erro ao calcular', e); setCalculoBackend(null); } finally { setCalculando(false); }
  };
  useEffect(() => { const timer = setTimeout(() => recalcularNoBackend(), 500); return () => clearTimeout(timer); }, [valorTotalTurnos, form.valorTransporteNum, inicioWall, fimWall]);
  useEffect(() => {
    const init = async () => {
      carregarVariaveis();
      const vagaStr = localStorage.getItem('uaifrila_vaga_editar');
      if (vagaStr) {
        try {
          const vagaLocal = JSON.parse(vagaStr);
          if (vagaLocal?.id) {
            setIsEditando(true); setVagaEdicao(vagaLocal);
            const inicioLocal = utcParaInputLocal(vagaLocal.data_inicio);
            const fimLocal = utcParaInputLocal(vagaLocal.data_fim);
            const valorServ = Number(vagaLocal.valor_servico || 75);
            const valorTransp = Number(vagaLocal.valor_transporte || 0);
            const listaFuncoes = await carregarFuncoes();
            const funcaoIdEdicao = Number(vagaLocal.funcao_id ?? vagaLocal.funcaoId) || listaFuncoes.find((f: any) => String(f.nome).toLowerCase() === String(vagaLocal.funcao || '').toLowerCase())?.id || listaFuncoes[0]?.id || null;
            const catEdicao = categorias.find((c: any) => (c.funcoes || []).some((f: any) => Number(f.id) === Number(funcaoIdEdicao)));
            if (catEdicao) { setCategoriaId(Number(catEdicao.id)); setFuncoes(catEdicao.funcoes || []); }
            const enderecoIdMural = Number(vagaLocal.endereco_id) || null;
            const enderecoMural = enderecoIdMural ? { id: enderecoIdMural, logradouro: vagaLocal.logradouro || '', numero: vagaLocal.numero || '', bairro: (vagaLocal.endereco_completo || '').split(',')[1]?.trim() || '', cep: vagaLocal.cep || '', cidade_nome: vagaLocal.cidade_nome || '', estado_sigla: vagaLocal.cidade_estado || '', endereco_completo: vagaLocal.endereco_completo || '', latitude: vagaLocal.endereco_latitude ?? null, longitude: vagaLocal.endereco_longitude ?? null } : null;
            setForm(f => ({
              ...f, funcaoId: funcaoIdEdicao, titulo: vagaLocal.titulo || '', descricao: vagaLocal.descricao || '',
              dataHoraInicio: inicioLocal, dataHoraFim: fimLocal,
              valorServicoStr: valorServ.toFixed(2).replace('.', ','), valorServicoNum: valorServ,
              valorTransporteStr: valorTransp.toFixed(2).replace('.', ','), valorTransporteNum: valorTransp,
              enderecoId: enderecoIdMural,
              enderecoAtivo: enderecoMural,
              quantidadeVagas: Number(vagaLocal.quantidade_vagas ?? vagaLocal.quantidadeVagas ?? 1) || 1,
              dataLimiteCandidatura: vagaLocal.data_limite_candidatura ? (() => { const d = new Date(vagaLocal.data_limite_candidatura); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; })() : '',
            }));
            if (Array.isArray(vagaLocal.turnos) && vagaLocal.turnos.length) {
              setTurnos(vagaLocal.turnos.map((x: any) => ({ data: String(x.data).slice(0, 10), hora_inicio: String(x.hora_inicio).slice(0, 5), hora_fim: String(x.hora_fim).slice(0, 5), valor_servico: Number(x.valor_servico || 0) })));
            } else if (vagaLocal.data_inicio && vagaLocal.data_fim) {
              setTurnos([{ data: inicioLocal.slice(0, 10), hora_inicio: inicioLocal.slice(11, 16), hora_fim: fimLocal.slice(11, 16), valor_servico: valorServ }]);
            }
            setCarregandoEnderecoAtivo(false);
            carregarDadosEdicaoDaApi(Number(vagaLocal.id), enderecoIdMural);
            return;
          }
        } catch (e: any) { setErro(`Não foi possível abrir a edição da vaga: ${e?.message || 'erro'}`); }
      }
      carregarFuncoes(); carregarTemplates(); carregarEnderecoAtivoAutomatico();
    };
    init();
  }, []);
  const validar = () => {
    if (!categoriaId) return 'Selecione a categoria';
    if (!form.funcaoId) return 'Selecione a funcao';
    if (!form.titulo || form.titulo.trim().length < 5) return 'Titulo minimo 5 caracteres';
    if (!form.descricao || form.descricao.trim().length < 10) return 'Descricao minima 10 caracteres';
    if (!turnos.length) return 'Defina os dias e turnos da vaga';
    if (antecedenciaMinutos === null) return 'Variáveis da vaga ainda não carregadas';
    if (!isEditando && inicioWall) { const agora = new Date(); agora.setMinutes(agora.getMinutes() + antecedenciaMinutos); if (new Date(inicioWall) < agora) return `Entrada deve ser > agora + ${antecedenciaMinutos}min`; }
    if (calculoBackend && !calculoBackend.valor_minimo_valido) return calculoBackend.mensagem_validacao || (taxas ? `Valor mínimo R$ ${taxas.valor_minimo_vaga.toFixed(2)}` : 'Valor mínimo não carregado');
    if (!Number(form.quantidadeVagas) || Number(form.quantidadeVagas) < 1 || Number(form.quantidadeVagas) > 20) return 'Quantidade de vagas deve ser entre 1 e 20';
    if (form.dataLimiteCandidatura && new Date(form.dataLimiteCandidatura).getTime() < Date.now()) return 'Data limite para candidatar deve ser no futuro';
    if (!form.enderecoId) return 'Selecione um endereço ativo - cadastre um endereço em Perfil se não tiver';
    return null;
  };
  const cancelarEdicao = () => {
    localStorage.removeItem('uaifrila_vaga_editar');
    setIsEditando(false); setVagaEdicao(null); setTurnos([]); setEtapa(0);
    setForm({ funcaoId: funcoes[0]?.id ?? null, titulo: '', descricao: '', dataHoraInicio: '', dataHoraFim: '', valorServicoStr: '75,00', valorServicoNum: 75.00, valorTransporteStr: '15,00', valorTransporteNum: 15, enderecoId: null, enderecoAtivo: null, quantidadeVagas: 1, dataLimiteCandidatura: '' });
    setErro(''); setSucesso(''); carregarEnderecoAtivoAutomatico();
  };
  const validarEtapa = (n: number): string | null => {
    if (n === 0) {
      if (!form.funcaoId) return 'Selecione a funcao';
      if (!form.titulo || form.titulo.trim().length < 5) return 'Titulo minimo 5 caracteres';
      if (!form.descricao || form.descricao.trim().length < 10) return 'Descricao minima 10 caracteres';
      if (!Number(form.quantidadeVagas) || Number(form.quantidadeVagas) < 1 || Number(form.quantidadeVagas) > 20) return 'Quantidade de vagas deve ser entre 1 e 20';
      if (form.dataLimiteCandidatura && new Date(form.dataLimiteCandidatura).getTime() < Date.now()) return 'Data limite para candidatar deve ser no futuro';
      return null;
    }
    if (n === 1) {
      if (!turnos.length) return 'Defina os dias e turnos da vaga';
      if (turnos.some((x: any) => !(Number(x.valor_servico) > 0))) return 'Todo turno precisa de valor do serviço maior que R$ 0';
      if (turnos.some((x: any) => !x.data || !x.hora_inicio || !x.hora_fim)) return 'Todo turno precisa de data, início e fim';
      if (antecedenciaMinutos === null) return 'Variáveis da vaga ainda não carregadas';
      if (!isEditando && inicioWall) { const agora = new Date(); agora.setMinutes(agora.getMinutes() + antecedenciaMinutos); if (new Date(inicioWall) < agora) return `Entrada deve ser > agora + ${antecedenciaMinutos}min`; }
      if (calculoBackend && !calculoBackend.valor_minimo_valido) return calculoBackend.mensagem_validacao || (taxas ? `Valor mínimo R$ ${taxas.valor_minimo_vaga.toFixed(2)}` : 'Valor mínimo não carregado');
      return null;
    }
    if (n === 2) {
      if (!form.enderecoId) return 'Selecione um endereço ativo - cadastre um endereço em Perfil se não tiver';
      if (valorTotalTurnos <= 0) return 'Valor do serviço deve ser maior que R$ 0 - volte e defina os dias e turnos';
      if (calculoBackend && !calculoBackend.valor_minimo_valido) return calculoBackend.mensagem_validacao || (taxas ? `Valor mínimo R$ ${taxas.valor_minimo_vaga.toFixed(2)}` : 'Valor mínimo não carregado');
      return null;
    }
    return validar();
  };
  const avancarEtapa = () => { const e = validarEtapa(etapa); if (e) { setErro(e); return; } setErro(''); setEtapa((s) => Math.min(s + 1, 3)); };
  const voltarEtapa = () => { setErro(''); setEtapa((s) => Math.max(s - 1, 0)); };
  const publicar = async () => {
    const msgErro = validar(); if (msgErro) { setErro(msgErro); return; }
    setCarregando(true); setErro(''); setSucesso('');
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
      const payload = {
        titulo: form.titulo, descricao: form.descricao, funcaoId: Number(form.funcaoId),
        valor_servico: valorTotalTurnos,
        valor_transporte: turnos.reduce((s: number, x: any) => s + Number(x.valor_transporte || 0), 0),
        data_inicio_local: inicioWall, data_fim_local: fimWall, timezone,
        quantidade_vagas: Number(form.quantidadeVagas) || 1,
        data_limite_candidatura: form.dataLimiteCandidatura ? new Date(form.dataLimiteCandidatura).toISOString() : null,
        endereco_id: form.enderecoId, turnos: turnosOrdenados,
      };
      const url = isEditando && vagaEdicao?.id ? `/api/vagas/${vagaEdicao.id}` : `/api/vagas`;
      const method = isEditando ? 'PUT' : 'POST';
      const data = await apiFetch(url, { method, body: JSON.stringify(payload) });
      setSucesso(isEditando ? `Vaga #${vagaEdicao.id} atualizada!` : `Vaga publicada! ${data.calculo ? `Freela recebe R$ ${data.calculo.freela_recebe_liquido.toFixed(2)}` : ''}`);
      localStorage.removeItem('uaifrila_vaga_editar');
      setTimeout(() => { if (propsSetTelaAtiva) propsSetTelaAtiva('trampos'); }, 1500);
    } catch (e: any) { setErro(e.message || 'Erro ao publicar vaga'); } finally { setCarregando(false); }
  };
  // Etapa 1 (Dias e turnos) NAO tem early-return em tela cheia: ela renderiza
  // dentro do mesmo card / indicador das outras etapas, e o rodape dela
  // (WizardNavegacao dentro da TelaAgendaVaga) e o UNICO conjunto de botoes.
  return (
    <div className={styles.pageContainer + ' ' + styles.gridMainSide}>
      <div className={styles.card}>
        <h1 className={styles.typography.h1}>⚡ {isEditando ? `Editando Vaga #${vagaEdicao?.id}` : 'Nova Vaga'} {calculando ? '(calculando...)' : ''}</h1>
        {isEditando && (<div className="mt-2"><button onClick={cancelarEdicao} className={styles.buttonSecondary}>✕ Cancelar edição / Nova vaga</button></div>)}
        <p className={styles.typography.caption + ' mt-1'}>Endereço ativo do usuário já vem marcado • Só troca se precisar</p>
        {erro && <div className={`${styles.errorBox} mt-4`}>{erro}</div>}
        {sucesso && <div className={`${styles.successBox} mt-4`}>{sucesso}</div>}
        <WizardIndicador etapas={ETAPAS_VAGA} etapa={etapa} />
        <div className="space-y-5 mt-6">
          {etapa === 0 && <EtapaVagaDados form={form} setForm={setForm} categorias={categorias} categoriaId={categoriaId} onTrocarCategoria={aoTrocarCategoria} funcoes={funcoes} carregandoFuncoes={carregandoFuncoes || carregandoCategorias} templates={templatesDaFuncao} aplicarTemplate={aplicarTemplate} />}
          {etapa === 1 && (antecedenciaMinutos === null
            ? <div className={styles.errorBox}>Carregando variáveis da vaga...</div>
            : <EtapaVagaAgenda turnos={turnos} onConfirmar={(novos: Turno[]) => { setTurnos(novos); setErro(''); setEtapa(2); }} onCancelar={() => { setErro(''); setEtapa(0); }} etapas={ETAPAS_VAGA} etapa={etapa} antecedenciaMinutos={antecedenciaMinutos} />)}
          {etapa === 2 && <EtapaVagaEnderecoValores form={form} setForm={setForm} carregandoEnderecoAtivo={carregandoEnderecoAtivo} turnos={turnos} turnosOrdenados={turnosOrdenados} valorTotalTurnos={valorTotalTurnos} calculoBackend={calculoBackend} />}
          {etapa === 3 && <EtapaVagaRevisao form={form} turnos={turnos} turnosOrdenados={turnosOrdenados} valorTotalTurnos={valorTotalTurnos} calculoBackend={calculoBackend} />}
          {etapa !== 1 && <WizardNavegacao etapas={ETAPAS_VAGA} etapa={etapa} onVoltar={voltarEtapa} onAvancar={avancarEtapa} onFinalizar={publicar} finalizarLabel={carregando ? 'Publicando...' : isEditando ? 'Atualizar Vaga' : 'Publicar Vaga'} carregando={carregando} podeFinalizar={!!form.enderecoId && !!form.funcaoId} />}
        </div>
      </div>
    </div>
  );
}
