import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiGetPublic, listaDaApi, mascaraMoeda } from '../../services/api';
import { UsuarioService } from '../../services/UsuarioService';
import { formatarCNPJ, formatarCPF } from '../../utils/mascaras';

// Cadastro igual ao frontend web (CadastroUnificado.tsx): wizard em
// 4 passos — Como você vai usar / Seus dados / Endereço / Termos e
// revisão. Nada é salvo durante o wizard: ao concluir, só pede o
// código (POST /api/auth/solicitar-codigo { email, tipo: 'cadastro',
// dadosCadastro }) e segue para a tela do código com o dadosCadastro
// montado igual ao web (montarDadosCadastro). Aceita route.params.tipo
// inicial (FREELA/CONTRATANTE/DUAL), vindo do slide da tela inicial.
const PASSOS = ['Como você vai usar', 'Seus dados', 'Endereço', 'Termos e revisão'];

// Os 5 aceites da etapa de termos do web (EtapaCadastroTermosRevisao).
const TERMOS = [
  { titulo: '1. Autônomo Art. 442-B CLT', texto: 'Sou autônomo, sem vínculo CLT. Não há horário fixo, só trampo por diária.' },
  { titulo: '2. LGPD', texto: 'Meus dados (CPF, e-mail, bairro) são usados só para conectar você ao trampo.' },
  { titulo: '3. MEI R$ 1.500', texto: 'Limite de R$ 1.500 por contratante por mês para não caracterizar vínculo.' },
  { titulo: '4. Cancelamento R$ 40', texto: 'Cancelamento em menos de 12h antes do trampo gera taxa de R$ 40.' },
  { titulo: '5. Intermediação 15%', texto: 'Taxa de intermediação de 15% sobre a diária. Freela recebe 85%.' },
];

const somenteDigitos = (v: string) => String(v || '').replace(/\D/g, '');
const semAcentos = (v: string) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const formatarCep = (v: string) => {
  const d = somenteDigitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

type Estado = { id: number; sigla: string; nome: string };
type Cidade = { id: number; nome: string };

export function TelaCadastro({ navigation, route }: any) {
  const { styles, palette } = useTheme();
  const insets = useSafeAreaInsets();

  const tipoInicial = String(route?.params?.tipo || '').toUpperCase();
  const checksIniciais = ['FREELA', 'CONTRATANTE', 'DUAL'].includes(tipoInicial)
    ? UsuarioService.parseTipoParaChecks(tipoInicial)
    : { trampar: true, contratar: false };
  const [queroTrampar, setQueroTrampar] = useState(checksIniciais.trampar);
  const [queroContratar, setQueroContratar] = useState(checksIniciais.contratar);
  const tipoChave = UsuarioService.getTipoChave(queroTrampar, queroContratar);

  const [passo, setPasso] = useState(0);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  // Seus dados
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [funcao, setFuncao] = useState('');
  const [valorHora, setValorHora] = useState('');
  const [bio, setBio] = useState('');
  const [temMei, setTemMei] = useState(false);

  // Endereço
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState('');
  const [numero, setNumero] = useState('');
  const [bairro, setBairro] = useState('');
  const [complemento, setComplemento] = useState('');
  const [estados, setEstados] = useState<Estado[]>([]);
  const [estadoId, setEstadoId] = useState<number | null>(null);
  const [cidades, setCidades] = useState<Cidade[]>([]);
  const [cidadeId, setCidadeId] = useState<number | null>(null);
  const [buscaCidade, setBuscaCidade] = useState('');
  const [carregandoEstados, setCarregandoEstados] = useState(false);
  const [carregandoCidades, setCarregandoCidades] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erroEndereco, setErroEndereco] = useState('');

  const [termos, setTermos] = useState<boolean[]>([false, false, false, false, false]);

  const carregarEstados = useCallback(async () => {
    setCarregandoEstados(true);
    setErroEndereco('');
    try {
      const d = await apiGetPublic('/api/estados/ativos');
      setEstados(listaDaApi(d, 'Estados'));
    } catch (e: any) {
      setErroEndereco(e?.message || 'Não foi possível carregar os estados');
    } finally {
      setCarregandoEstados(false);
    }
  }, []);

  useEffect(() => { carregarEstados(); }, [carregarEstados]);

  const carregarCidades = useCallback(async (idEstado: number): Promise<Cidade[]> => {
    setCarregandoCidades(true);
    setErroEndereco('');
    try {
      const d = await apiGetPublic(`/api/cidades/estado/${idEstado}`);
      const lista = listaDaApi(d, 'Cidades do estado');
      setCidades(lista);
      return lista;
    } catch (e: any) {
      setCidades([]);
      setErroEndereco(e?.message || 'Não foi possível carregar as cidades');
      return [];
    } finally {
      setCarregandoCidades(false);
    }
  }, []);

  const selecionarEstado = (id: number) => {
    setEstadoId(id);
    setCidadeId(null);
    setBuscaCidade('');
    carregarCidades(id);
  };

  // ViaCEP igual ao web (BlocoEndereco): preenche logradouro/bairro e,
  // quando a UF/cidade batem com as listas públicas, já seleciona
  // estado e cidade. Se não bater, a pessoa seleciona manualmente —
  // nada é assumido.
  const buscarCep = async () => {
    const cepLimpo = somenteDigitos(cep);
    if (cepLimpo.length !== 8 || buscandoCep) return;
    setBuscandoCep(true);
    setErroEndereco('');
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      if (!r.ok) throw new Error(`ViaCEP respondeu ${r.status}`);
      const d: any = await r.json();
      if (d?.erro) { setErroEndereco('CEP não encontrado no ViaCEP'); return; }
      if (d.logradouro) setEndereco(d.logradouro);
      if (d.bairro) setBairro(d.bairro);
      const estado = estados.find((s) => s.sigla?.toUpperCase() === String(d.uf || '').toUpperCase());
      if (estado) {
        setEstadoId(estado.id);
        setCidadeId(null);
        const lista = await carregarCidades(estado.id);
        const cidade = lista.find((c) => semAcentos(c.nome) === semAcentos(d.localidade || ''));
        if (cidade) setCidadeId(cidade.id);
      }
    } catch (e: any) {
      setErroEndereco(e?.message || 'Não foi possível consultar o CEP');
    } finally {
      setBuscandoCep(false);
    }
  };

  const cidadesFiltradas = useMemo(() => {
    const busca = semAcentos(buscaCidade);
    const lista = busca ? cidades.filter((c) => semAcentos(c.nome).includes(busca)) : cidades;
    return lista.slice(0, 40);
  }, [cidades, buscaCidade]);

  const cidadeSelecionada = cidades.find((c) => c.id === cidadeId);
  const estadoSelecionado = estados.find((s) => s.id === estadoId);

  const validarPasso = (n: number): string | null => {
    if (n === 0) {
      if (!queroTrampar && !queroContratar) return 'Escolha Trampar ou Contratar';
      return null;
    }
    if (n === 1) {
      if (!nome.trim()) return 'Informe seu nome completo';
      if (somenteDigitos(cpf).length !== 11) return 'CPF deve ter 11 dígitos';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Informe um e-mail válido';
      if (cnpj && somenteDigitos(cnpj).length !== 14) return 'CNPJ deve ter 14 dígitos';
      if (queroTrampar) {
        if (!funcao.trim()) return 'Informe sua função principal (ex.: Garçom)';
        const valor = Number(valorHora.replace(/\./g, '').replace(',', '.'));
        if (!Number.isFinite(valor) || valor <= 0) return 'Informe seu valor por hora';
      }
      return null;
    }
    if (n === 2) {
      if (somenteDigitos(cep).length !== 8) return 'Informe um CEP válido';
      if (!endereco.trim()) return 'Preencha o endereço / logradouro';
      if (!numero.trim()) return 'Preencha o número';
      if (!bairro.trim()) return 'Preencha o bairro';
      if (!estadoId) return 'Selecione o estado';
      if (!cidadeId) return 'Selecione a cidade';
      return null;
    }
    if (n === 3 && !termos.every(Boolean)) return 'Marque os 5 termos para concluir o cadastro';
    return null;
  };

  const avancar = () => {
    const problema = validarPasso(passo);
    if (problema) { setErro(problema); return; }
    setErro('');
    setPasso((s) => Math.min(s + 1, PASSOS.length - 1));
  };

  const voltar = () => {
    setErro('');
    if (passo === 0) { navigation.goBack(); return; }
    setPasso((s) => s - 1);
  };

  // Mesmo formato do montarDadosCadastro do web.
  const montarDadosCadastro = () => {
    const valor = queroTrampar ? Number(valorHora.replace(/\./g, '').replace(',', '.')) : null;
    const funcaoFinal = queroTrampar ? funcao.trim() : null;
    return {
      nome: nome.trim(), nome_completo: nome.trim(),
      cpf: somenteDigitos(cpf), cnpj: somenteDigitos(cnpj) || null,
      email: email.trim().toLowerCase(),
      nomeFantasia: nomeFantasia.trim() || null, nome_fantasia: nomeFantasia.trim() || null,
      funcao: funcaoFinal, funcao_principal: funcaoFinal,
      valorHora: valor, valor_hora_base: valor,
      bio: bio.trim() || null,
      tipo_chave: tipoChave, tipoChave,
      temMei: !!temMei, tem_mei: !!temMei,
      endereco: {
        logradouro: endereco.trim(), endereco: endereco.trim(),
        bairro: bairro.trim(), cep: formatarCep(cep), numero: numero.trim(),
        complemento: complemento.trim(), cidade_id: cidadeId, cidadeId,
      },
      bairro: bairro.trim(), cep: formatarCep(cep), numero: numero.trim(),
      complemento: complemento.trim(), cidade_id: cidadeId,
    };
  };

  const finalizar = async () => {
    if (carregando) return;
    const problema = validarPasso(0) || validarPasso(1) || validarPasso(2) || validarPasso(3);
    if (problema) { setErro(problema); return; }
    const dadosCadastro = montarDadosCadastro();
    setCarregando(true);
    setErro('');
    try {
      await apiGetPublic('/api/auth/solicitar-codigo', {
        method: 'POST',
        body: JSON.stringify({ email: dadosCadastro.email, tipo: 'cadastro', dadosCadastro }),
      });
      navigation.navigate('Codigo', {
        email: dadosCadastro.email, tipo: 'cadastro', dadosCadastro,
      });
    } catch (e: any) {
      setErro(e?.message || 'Erro ao enviar o código de cadastro');
    } finally {
      setCarregando(false);
    }
  };

  const campo = (
    rotulo: string,
    valor: string,
    aoMudar: (v: string) => void,
    extras: any = {},
  ) => (
    <View>
      <Text style={styles.label}>{rotulo}</Text>
      <TextInput
        style={styles.input}
        value={valor}
        onChangeText={aoMudar}
        placeholderTextColor={palette.placeholder}
        accessibilityLabel={rotulo}
        {...extras}
      />
    </View>
  );

  const opcaoTipo = (
    icone: string, titulo: string, descricao: string,
    ativo: boolean, aoTocar: () => void,
  ) => (
    <TouchableOpacity
      accessibilityRole="checkbox"
      accessibilityState={{ checked: ativo }}
      accessibilityLabel={titulo}
      onPress={aoTocar}
      style={[ativo ? styles.cardHighlight : styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
      <Icone nome={icone} tamanho={28} cor={ativo ? palette.border : palette.text} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.body, { fontWeight: '900', textTransform: 'uppercase' }]}>{titulo}</Text>
        <Text style={styles.bodySmall}>{descricao}</Text>
      </View>
      <View style={{
        width: 28, height: 28, borderWidth: 2, borderColor: palette.border,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: ativo ? palette.card : 'transparent',
      }}>
        {ativo && <Icone nome="check" tamanho={18} />}
      </View>
    </TouchableOpacity>
  );

  return (
    <TelaBase
      titulo="Cadastro"
      subtitulo={`Passo ${passo + 1} de ${PASSOS.length} — ${PASSOS[passo]}`}
      rodape={(
        <View style={[styles.barraInferior, {
          flexDirection: 'row', gap: 12, paddingBottom: 12 + insets.bottom,
        }]}>
          <View style={{ flex: 1 }}>
            <AppButton title="Voltar" variant="secondary" disabled={carregando} onPress={voltar} />
          </View>
          <View style={{ flex: 2 }}>
            {passo < PASSOS.length - 1 ? (
              <AppButton title="Continuar" onPress={avancar} />
            ) : (
              <AppButton
                title={carregando ? 'Enviando código…' : `Cadastrar como ${tipoChave}`}
                loading={carregando}
                onPress={finalizar}
              />
            )}
          </View>
        </View>
      )}>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
        {PASSOS.map((_, i) => (
          <View
            key={i}
            style={{
              flex: 1, height: 6, borderRadius: 3,
              backgroundColor: i <= passo ? palette.accent : palette.tracoInativo,
            }}
          />
        ))}
      </View>
      <ErrorBox msg={erro} />

      {passo === 0 && (
        <View>
          {opcaoTipo('briefcase', 'Quero trampar', 'Receber trampos como freela', queroTrampar,
            () => setQueroTrampar((v) => !v))}
          {opcaoTipo('users', 'Quero contratar', 'Publicar vagas e contratar freelas', queroContratar,
            () => setQueroContratar((v) => !v))}
          {queroTrampar && queroContratar && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>Você será DUAL: trampar e contratar com a mesma conta.</Text>
            </View>
          )}
          <Text style={styles.caption}>Tipo selecionado: {tipoChave}</Text>
        </View>
      )}

      {passo === 1 && (
        <View>
          {campo('Nome completo *', nome, setNome, { placeholder: 'Seu nome completo', autoComplete: 'name' })}
          {campo('CPF *', formatarCPF(cpf), (v) => setCpf(somenteDigitos(v).slice(0, 11)),
            { placeholder: '000.000.000-00', keyboardType: 'number-pad', maxLength: 14 })}
          {campo('E-mail *', email, setEmail,
            { placeholder: 'voce@email.com', keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false, autoComplete: 'email' })}
          {queroContratar && (
            <>
              {campo('Nome fantasia', nomeFantasia, setNomeFantasia, { placeholder: 'Nome do bar / empresa' })}
              {campo('CNPJ (opcional)', formatarCNPJ(cnpj), (v) => setCnpj(somenteDigitos(v).slice(0, 14)),
                { placeholder: '00.000.000/0000-00', keyboardType: 'number-pad', maxLength: 18 })}
            </>
          )}
          {queroTrampar && (
            <>
              {campo('Função principal *', funcao, setFuncao, { placeholder: 'Ex.: Garçom, Bartender, Cozinheiro' })}
              {campo('Valor por hora (R$) *', valorHora,
                (v) => setValorHora(mascaraMoeda(v)),
                { placeholder: '0,00', keyboardType: 'number-pad' })}
              <Text style={styles.label}>Bio</Text>
              <TextInput
                style={styles.textarea}
                value={bio}
                onChangeText={setBio}
                multiline
                placeholder="Conte sua experiência com trampos…"
                placeholderTextColor={palette.placeholder}
                accessibilityLabel="Bio"
              />
              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{ checked: temMei }}
                accessibilityLabel="Tenho MEI"
                onPress={() => setTemMei((v) => !v)}
                style={[styles.cardSmall, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                <View style={{
                  width: 28, height: 28, borderWidth: 2, borderColor: palette.border,
                  alignItems: 'center', justifyContent: 'center',
                  backgroundColor: temMei ? palette.accent : 'transparent',
                }}>
                  {temMei && <Icone nome="check" tamanho={18} />}
                </View>
                <Text style={[styles.body, { flex: 1 }]}>Tenho MEI</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {passo === 2 && (
        <View>
          <ErrorBox msg={erroEndereco} />
          <Text style={styles.label}>CEP *</Text>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={formatarCep(cep)}
              onChangeText={(v) => setCep(somenteDigitos(v).slice(0, 8))}
              onBlur={buscarCep}
              placeholder="38400-000"
              placeholderTextColor={palette.placeholder}
              keyboardType="number-pad"
              maxLength={9}
              accessibilityLabel="CEP"
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Buscar endereço pelo CEP"
              disabled={buscandoCep || somenteDigitos(cep).length !== 8}
              onPress={buscarCep}
              style={[styles.chip, {
                height: 48, alignItems: 'center', justifyContent: 'center',
                opacity: somenteDigitos(cep).length === 8 ? 1 : 0.55,
              }]}>
              {buscandoCep
                ? <ActivityIndicator color={palette.accent} />
                : <Icone nome="search" tamanho={20} />}
            </TouchableOpacity>
          </View>
          {campo('Endereço / Logradouro *', endereco, setEndereco, { placeholder: 'Rua / Avenida' })}
          {campo('Número *', numero, setNumero, { placeholder: '123', keyboardType: 'number-pad' })}
          {campo('Bairro *', bairro, setBairro, { placeholder: 'Centro' })}
          {campo('Complemento', complemento, setComplemento, { placeholder: 'Apto, bloco' })}

          <Text style={styles.label}>Estado *</Text>
          {carregandoEstados ? (
            <ActivityIndicator color={palette.accent} style={{ alignSelf: 'flex-start', marginBottom: 12 }} />
          ) : estados.length === 0 ? (
            <View style={{ marginBottom: 12 }}>
              <AppButton title="Recarregar estados" variant="secondary" onPress={carregarEstados} />
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8, paddingRight: 4 }}>
                {estados.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: estadoId === s.id }}
                    accessibilityLabel={`${s.sigla} - ${s.nome}`}
                    onPress={() => selecionarEstado(s.id)}
                    style={estadoId === s.id ? styles.chipAtivo : styles.chip}>
                    <Text style={estadoId === s.id ? styles.chipTextAtivo : styles.chipText}>{s.sigla}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          )}

          <Text style={styles.label}>Cidade *</Text>
          {!estadoId ? (
            <Text style={[styles.bodySmall, { marginBottom: 12 }]}>Selecione o estado para ver as cidades.</Text>
          ) : carregandoCidades ? (
            <ActivityIndicator color={palette.accent} style={{ alignSelf: 'flex-start', marginBottom: 12 }} />
          ) : (
            <>
              {cidadeSelecionada && (
                <View style={[styles.successBox, { marginBottom: 12 }]}>
                  <Text style={styles.successText}>
                    Cidade selecionada: {cidadeSelecionada.nome}
                    {estadoSelecionado ? ` / ${estadoSelecionado.sigla}` : ''}
                  </Text>
                </View>
              )}
              <TextInput
                style={styles.input}
                value={buscaCidade}
                onChangeText={setBuscaCidade}
                placeholder="Buscar cidade…"
                placeholderTextColor={palette.placeholder}
                accessibilityLabel="Buscar cidade"
              />
              {cidadesFiltradas.length === 0 ? (
                <Text style={styles.bodySmall}>Nenhuma cidade ativa encontrada para esta busca.</Text>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {cidadesFiltradas.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: cidadeId === c.id }}
                      accessibilityLabel={c.nome}
                      onPress={() => setCidadeId(c.id)}
                      style={cidadeId === c.id ? styles.chipAtivo : styles.chip}>
                      <Text style={cidadeId === c.id ? styles.chipTextAtivo : styles.chipText}>{c.nome}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {cidades.length > cidadesFiltradas.length && (
                <Text style={[styles.caption, { marginTop: 8 }]}>
                  Mostrando {cidadesFiltradas.length} de {cidades.length} cidades — refine a busca.
                </Text>
              )}
            </>
          )}
        </View>
      )}

      {passo === 3 && (
        <View>
          <Text style={[styles.body, { fontWeight: '900', marginBottom: 12 }]}>
            Termos de aceite — marque os 5 para concluir
          </Text>
          {TERMOS.map((termo, i) => (
            <TouchableOpacity
              key={termo.titulo}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: termos[i] }}
              accessibilityLabel={termo.titulo}
              onPress={() => setTermos((old) => old.map((v, k) => (k === i ? !v : v)))}
              style={[styles.cardSmall, { flexDirection: 'row', gap: 12, alignItems: 'flex-start' }]}>
              <View style={{
                width: 28, height: 28, borderWidth: 2, borderColor: palette.border,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: termos[i] ? palette.accent : 'transparent',
              }}>
                {termos[i] && <Icone nome="check" tamanho={18} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.bodySmall, { fontWeight: '900' }]}>{termo.titulo}</Text>
                <Text style={styles.bodySmall}>{termo.texto}</Text>
              </View>
            </TouchableOpacity>
          ))}
          <View style={styles.card}>
            <Text style={[styles.body, { fontWeight: '900', marginBottom: 8 }]}>
              Revisão — nada foi salvo ainda
            </Text>
            <Text style={styles.bodySmall}>
              {nome.trim()} • CPF {formatarCPF(cpf)} • {email.trim().toLowerCase()} • {tipoChave}
            </Text>
            <Text style={styles.bodySmall}>
              {endereco.trim()} {numero.trim()}, {bairro.trim()}
              {cidadeSelecionada ? ` — ${cidadeSelecionada.nome}` : ''}
              {estadoSelecionado ? ` / ${estadoSelecionado.sigla}` : ''} — CEP {formatarCep(cep)}
            </Text>
            <Text style={[styles.caption, { marginTop: 8 }]}>
              Ao concluir, só é enviado o código de verificação para o seu e-mail.
              O usuário e o endereço só são gravados depois, ao validar o código.
            </Text>
          </View>
        </View>
      )}
    </TelaBase>
  );
}
