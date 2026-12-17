// Endereço compartilhado: formulário (novo/editar, com ViaCEP e
// estado/cidade da API) usado pelo Perfil e pela tela de publicar vaga,
// e o modal de seleção de endereço da vaga (lista + cadastrar novo),
// igual ao BlocoEndereco/CadastroEndereco do frontend web.
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Modal, ScrollView, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { AppButton, ErrorBox } from './AppButton';
import { Icone } from './Icone';
import { apiGetPublic, apiPost, apiPut, listaDaApi } from '../services/api';

const ENDERECO_VAZIO = {
  apelido: '', tipo_endereco_id: 0, cep: '', logradouro: '', numero: '',
  bairro: '', complemento: '', cidade_id: 0,
};

// Endereco completo a partir dos campos reais de /api/enderecos/meus
// (linhas cruas + cidade aninhada { nome, estado }).
export function enderecoTexto(e: any): string {
  if (!e) return '—';
  const rua = [e.logradouro, e.numero].filter(Boolean).join(' ');
  const cidade = [e.cidade?.nome || e.cidade_nome, e.cidade?.estado || e.cidade_estado_sigla]
    .filter(Boolean).join(' - ');
  const partes = [rua, e.complemento, e.bairro, cidade, e.cep ? `CEP ${e.cep}` : '']
    .filter(Boolean).join(', ');
  return partes || e.endereco_completo || `Endereço #${e.id}`;
}

function formDoEndereco(endereco: any) {
  if (!endereco) return { ...ENDERECO_VAZIO };
  return {
    apelido: endereco.apelido || '',
    tipo_endereco_id: Number(endereco.tipo_endereco_id ?? endereco.tipoEnderecoId ?? 0),
    cep: endereco.cep || '', logradouro: endereco.logradouro || '',
    numero: endereco.numero || '', bairro: endereco.bairro || '',
    complemento: endereco.complemento || '',
    cidade_id: Number(endereco.cidade_id ?? endereco.cidadeId ?? 0),
  };
}

function estadoDoEndereco(endereco: any): number | null {
  if (!endereco) return null;
  return Number(endereco.cidade?.estado_id ?? endereco.cidade?.estadoId
    ?? endereco.estado_id ?? 0) || null;
}

// Formulário de endereço (novo quando enderecoInicial é null, edição
// quando vem um endereço). Novo endereço só nasce ativo se for o
// primeiro do usuário (primeiroEndereco) — selecionar para a vaga é
// separado de endereço ativo. Erro da API aparece no formulário e o
// preenchimento é mantido.
export function FormularioEndereco({ enderecoInicial, primeiroEndereco, onSalvar, onCancelar }: {
  enderecoInicial?: any | null;
  primeiroEndereco?: boolean;
  onSalvar: (salvo: any) => void | Promise<void>;
  onCancelar: () => void;
}) {
  const { styles, palette } = useTheme();
  const editandoId = enderecoInicial?.id ? Number(enderecoInicial.id) : null;
  const [form, setForm] = useState<any>(() => formDoEndereco(enderecoInicial));
  const [estados, setEstados] = useState<any[]>([]);
  const [cidades, setCidades] = useState<any[]>([]);
  const [tiposEndereco, setTiposEndereco] = useState<any[]>([]);
  const [estadoId, setEstadoId] = useState<number | null>(() => estadoDoEndereco(enderecoInicial));
  const [buscaCidade, setBuscaCidade] = useState('');
  const [carregandoListas, setCarregandoListas] = useState(true);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const carregarCidades = useCallback(async (idEstado: number) => {
    const lista = listaDaApi(await apiGetPublic(`/api/cidades/estado/${idEstado}`), 'Cidades')
      .filter((cidade: any) => cidade.ativa !== false && cidade.ativo !== false);
    setCidades(lista);
    return lista;
  }, []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [estadosResposta, tiposResposta] = await Promise.all([
          apiGetPublic('/api/estados/ativos'), apiGetPublic('/api/tipos-endereco'),
        ]);
        if (!vivo) return;
        setEstados(listaDaApi(estadosResposta, 'Estados').filter((estado: any) => estado.ativo !== false));
        const tipos = listaDaApi(tiposResposta, 'Tipos de endereço');
        setTiposEndereco(tipos);
        // Novo endereço: tipo padrão é o primeiro da lista (igual ao Perfil).
        setForm((atual: any) => (atual.tipo_endereco_id
          ? atual : { ...atual, tipo_endereco_id: Number(tipos[0]?.id || 0) }));
        const idEstado = estadoDoEndereco(enderecoInicial);
        if (idEstado) await carregarCidades(idEstado);
      } catch (e: any) {
        if (vivo) setErro(e?.message || 'Não foi possível carregar estados e tipos de endereço');
      } finally {
        if (vivo) setCarregandoListas(false);
      }
    })();
    return () => { vivo = false; };
    // Monta uma vez por abertura (quem chama usa key para remontar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selecionarEstado = async (idEstado: number) => {
    setEstadoId(idEstado);
    setBuscaCidade('');
    setForm((atual: any) => ({ ...atual, cidade_id: 0 }));
    setErro('');
    try { await carregarCidades(idEstado); }
    catch (e: any) { setCidades([]); setErro(e?.message || 'Não foi possível carregar as cidades'); }
  };

  const buscarCep = async () => {
    const cep = String(form.cep || '').replace(/\D/g, '');
    if (cep.length !== 8) { setErro('Informe um CEP com 8 dígitos'); return; }
    setBuscandoCep(true); setErro('');
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      if (!resposta.ok) throw new Error(`ViaCEP respondeu ${resposta.status}`);
      const dados: any = await resposta.json();
      if (dados.erro) throw new Error('CEP não encontrado no ViaCEP');
      setForm((atual: any) => ({
        ...atual, cep,
        logradouro: dados.logradouro || atual.logradouro,
        bairro: dados.bairro || atual.bairro,
        complemento: dados.complemento || atual.complemento,
      }));
      const estado = estados.find((item) =>
        String(item.sigla || '').toUpperCase() === String(dados.uf || '').toUpperCase());
      if (!estado) throw new Error('Estado do CEP não está ativo na API');
      setEstadoId(Number(estado.id));
      setBuscaCidade('');
      const listaCidades = await carregarCidades(Number(estado.id));
      const cidade = listaCidades.find((item) =>
        String(item.nome || '').toLowerCase() === String(dados.localidade || '').toLowerCase());
      if (!cidade) throw new Error('Cidade do CEP não está ativa na API; escolha estado e cidade manualmente');
      setForm((atual: any) => ({ ...atual, cidade_id: Number(cidade.id) }));
    } catch (e: any) { setErro(e?.message || 'Não foi possível consultar o CEP'); }
    finally { setBuscandoCep(false); }
  };

  const salvar = async () => {
    if (!form.logradouro.trim()) { setErro('Logradouro obrigatório'); return; }
    if (!form.cidade_id) { setErro('Cidade obrigatória'); return; }
    if (!form.tipo_endereco_id) { setErro('Tipo de endereço obrigatório'); return; }
    setSalvando(true); setErro('');
    try {
      const payload = { ...form, cep: String(form.cep || '').replace(/\D/g, '') };
      const resposta = editandoId
        ? await apiPut(`/api/enderecos/${editandoId}`, payload)
        : await apiPost('/api/enderecos', { ...payload, ativo: !!primeiroEndereco });
      await onSalvar(resposta?.data ?? resposta);
    } catch (e: any) { setErro(e?.message || 'Não foi possível salvar o endereço'); }
    finally { setSalvando(false); }
  };

  const cidadesVisiveis = buscaCidade.trim()
    ? cidades.filter((cidade: any) =>
      String(cidade.nome || '').toLowerCase().includes(buscaCidade.trim().toLowerCase()))
    : cidades;

  return (
    <View>
      <Text style={[styles.body, { fontWeight: '900', marginBottom: 12 }]}>
        {editandoId ? 'Editar endereço' : 'Cadastrar endereço'}
      </Text>
      <ErrorBox msg={erro} />
      {carregandoListas ? (
        <View style={[styles.linha, { marginBottom: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.bodySmall}>Carregando estados e tipos de endereço...</Text>
        </View>
      ) : null}
      <Text style={styles.label}>Apelido</Text>
      <TextInput style={styles.input} value={form.apelido}
        onChangeText={(valor) => setForm({ ...form, apelido: valor })}
        placeholder="Casa, Trabalho" placeholderTextColor={palette.placeholder}
        accessibilityLabel="Apelido do endereço" />
      <Text style={styles.label}>Tipo</Text>
      <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
        {tiposEndereco.map((tipoEndereco: any) => (
          <TouchableOpacity key={String(tipoEndereco.id)}
            onPress={() => setForm({ ...form, tipo_endereco_id: Number(tipoEndereco.id) })}
            style={Number(form.tipo_endereco_id) === Number(tipoEndereco.id) ? styles.chipAtivo : styles.chip}
            accessibilityRole="radio"
            accessibilityState={{ selected: Number(form.tipo_endereco_id) === Number(tipoEndereco.id) }}
            accessibilityLabel={`Tipo de endereço ${tipoEndereco.nome}`}>
            <Text style={Number(form.tipo_endereco_id) === Number(tipoEndereco.id) ? styles.chipTextAtivo : styles.chipText}>
              {tipoEndereco.nome}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.label}>CEP</Text>
      <View style={[styles.linha, { alignItems: 'flex-start', marginBottom: 12 }]}>
        <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={form.cep}
          onChangeText={(valor) => setForm({ ...form, cep: valor })}
          placeholder="38400-000" placeholderTextColor={palette.placeholder}
          keyboardType="numeric" accessibilityLabel="CEP" />
        <TouchableOpacity onPress={buscarCep} disabled={buscandoCep} style={styles.chip}
          accessibilityRole="button" accessibilityLabel="Buscar CEP no ViaCEP">
          {buscandoCep
            ? <ActivityIndicator color={palette.link} />
            : <Icone nome="search" tamanho={20} cor={palette.link} />}
        </TouchableOpacity>
      </View>
      <Text style={styles.label}>Estado *</Text>
      <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
        {estados.map((estado: any) => (
          <TouchableOpacity key={String(estado.id)}
            onPress={() => selecionarEstado(Number(estado.id))}
            style={estadoId === Number(estado.id) ? styles.chipAtivo : styles.chip}
            accessibilityRole="radio"
            accessibilityState={{ selected: estadoId === Number(estado.id) }}
            accessibilityLabel={`Estado ${estado.nome || estado.sigla}`}>
            <Text style={estadoId === Number(estado.id) ? styles.chipTextAtivo : styles.chipText}>
              {estado.sigla}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.label}>Cidade *</Text>
      {cidades.length === 0 ? (
        <Text style={[styles.bodySmall, { marginBottom: 12 }]}>
          Escolha um estado para carregar as cidades.
        </Text>
      ) : (
        <>
          {cidades.length > 12 ? (
            <TextInput style={styles.input} value={buscaCidade} onChangeText={setBuscaCidade}
              placeholder="Buscar cidade..." placeholderTextColor={palette.placeholder}
              accessibilityLabel="Buscar cidade" />
          ) : null}
          <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
            {cidadesVisiveis.map((cidade: any) => (
              <TouchableOpacity key={String(cidade.id)}
                onPress={() => setForm({ ...form, cidade_id: Number(cidade.id) })}
                style={Number(form.cidade_id) === Number(cidade.id) ? styles.chipAtivo : styles.chip}
                accessibilityRole="radio"
                accessibilityState={{ selected: Number(form.cidade_id) === Number(cidade.id) }}
                accessibilityLabel={`Cidade ${cidade.nome}`}>
                <Text style={Number(form.cidade_id) === Number(cidade.id) ? styles.chipTextAtivo : styles.chipText}>
                  {cidade.nome}
                </Text>
              </TouchableOpacity>
            ))}
            {cidadesVisiveis.length === 0 ? (
              <Text style={styles.bodySmall}>Nenhuma cidade com esse nome neste estado.</Text>
            ) : null}
          </View>
        </>
      )}
      <Text style={styles.label}>Logradouro *</Text>
      <TextInput style={styles.input} value={form.logradouro}
        onChangeText={(valor) => setForm({ ...form, logradouro: valor })}
        placeholder="Rua / Avenida" placeholderTextColor={palette.placeholder}
        accessibilityLabel="Logradouro" />
      <Text style={styles.label}>Número</Text>
      <TextInput style={styles.input} value={form.numero}
        onChangeText={(valor) => setForm({ ...form, numero: valor })}
        placeholder="Número" placeholderTextColor={palette.placeholder}
        accessibilityLabel="Número" />
      <Text style={styles.label}>Bairro</Text>
      <TextInput style={styles.input} value={form.bairro}
        onChangeText={(valor) => setForm({ ...form, bairro: valor })}
        placeholder="Bairro" placeholderTextColor={palette.placeholder}
        accessibilityLabel="Bairro" />
      <Text style={styles.label}>Complemento</Text>
      <TextInput style={styles.input} value={form.complemento}
        onChangeText={(valor) => setForm({ ...form, complemento: valor })}
        placeholder="Apto, bloco" placeholderTextColor={palette.placeholder}
        accessibilityLabel="Complemento" />
      <View style={{ gap: 10 }}>
        <AppButton title="Salvar endereço" loading={salvando} onPress={salvar} />
        <AppButton title="Cancelar" variant="secondary" onPress={onCancelar} />
      </View>
    </View>
  );
}

// Modal da vaga: lista de endereços cadastrados para selecionar e
// formulário de novo endereço, sem sair do fluxo de publicar.
export function ModalEnderecosVaga({ visivel, enderecos, selecionadoId, primeiroEndereco, onSelecionar, onFechar, onNovoSalvo }: {
  visivel: boolean;
  enderecos: any[];
  // Só true quando a lista carregou e está vazia: aí o novo endereço
  // nasce ativo. Com endereços existentes, ele NÃO vira o ativo.
  primeiroEndereco?: boolean;
  selecionadoId?: number | null;
  onSelecionar: (endereco: any) => void;
  onFechar: () => void;
  onNovoSalvo: (salvo: any) => void | Promise<void>;
}) {
  const { styles, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const [modo, setModo] = useState<'lista' | 'novo'>('lista');

  useEffect(() => {
    // Sem nenhum endereço cadastrado, abre direto no cadastro.
    if (visivel) setModo(enderecos.length ? 'lista' : 'novo');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visivel]);

  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={onFechar}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' }}>
        <View style={{
          backgroundColor: palette.card, borderTopWidth: 2, borderTopColor: palette.border,
          paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 + insets.bottom,
          maxHeight: '92%',
        }}>
          <View style={[styles.linha, { justifyContent: 'space-between', marginBottom: 12 }]}>
            <Text style={[styles.body, { fontWeight: '900', fontSize: 16 }]}>
              {modo === 'lista' ? 'Endereço da vaga' : 'Novo endereço'}
            </Text>
            <TouchableOpacity onPress={onFechar} accessibilityRole="button"
              accessibilityLabel="Fechar endereços" style={{ padding: 6 }}>
              <Icone nome="x" tamanho={22} />
            </TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {modo === 'lista' ? (
              <View>
                <Text style={[styles.caption, { marginBottom: 10 }]}>
                  Toque em um endereço para usar nesta vaga.
                </Text>
                {enderecos.length === 0 ? (
                  <Text style={[styles.bodySmall, { marginBottom: 12 }]}>
                    Você ainda não tem endereço cadastrado.
                  </Text>
                ) : enderecos.map((e: any) => {
                  const selecionado = Number(selecionadoId) === Number(e.id);
                  return (
                    <TouchableOpacity key={String(e.id)} accessibilityRole="radio"
                      accessibilityState={{ selected: selecionado }}
                      accessibilityLabel={`Endereço ${e.apelido || ''} ${enderecoTexto(e)}${e.ativo ? ', endereço ativo' : ''}${selecionado ? ', selecionado para a vaga' : ''}`}
                      onPress={() => onSelecionar(e)}
                      style={{
                        borderWidth: 2,
                        borderColor: selecionado ? palette.border : palette.tracoInativo,
                        backgroundColor: selecionado ? palette.accent : palette.card,
                        padding: 12, marginBottom: 10,
                      }}>
                      <Text style={[styles.bodySmall, {
                        fontWeight: '900', color: selecionado ? '#000000' : palette.text,
                      }]}>
                        {e.apelido || 'Endereço'}{e.ativo ? ' • ativo' : ''}{selecionado ? ' • selecionado' : ''}
                      </Text>
                      <Text style={[styles.bodySmall, { color: selecionado ? '#000000' : palette.text }]}>
                        {enderecoTexto(e)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <AppButton title="Cadastrar novo endereço" variant="warning"
                  onPress={() => setModo('novo')} />
              </View>
            ) : (
              <View>
                {enderecos.length ? (
                  <TouchableOpacity onPress={() => setModo('lista')} accessibilityRole="button"
                    accessibilityLabel="Voltar para a lista de endereços"
                    style={[styles.linha, { alignSelf: 'flex-start', marginBottom: 12, paddingVertical: 4 }]}>
                    <Icone nome="arrow-left" tamanho={20} />
                    <Text style={styles.linkText}>Meus endereços</Text>
                  </TouchableOpacity>
                ) : null}
                <FormularioEndereco
                  primeiroEndereco={!!primeiroEndereco}
                  onSalvar={onNovoSalvo}
                  onCancelar={() => (enderecos.length ? setModo('lista') : onFechar())} />
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
