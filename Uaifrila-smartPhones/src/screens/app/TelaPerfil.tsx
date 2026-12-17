import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useTheme } from '../../context/ThemeContext';
import { tipoDoUsuario, useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiFetch, apiGetPublic, apiPost, apiPut, listaDaApi } from '../../services/api';

const ENDERECO_VAZIO = { apelido: '', tipo_endereco_id: 0, cep: '', logradouro: '', numero: '', bairro: '', complemento: '', cidade_id: 0 };

function usuarioDaResposta(resposta: any): any {
  const usuario = resposta?.usuario?.id ? resposta.usuario
    : resposta?.data?.usuario?.id ? resposta.data.usuario
    : resposta?.data?.id ? resposta.data
    : resposta?.id ? resposta : null;
  if (!usuario?.id) throw new Error('API /auth/me não retornou usuário');
  return usuario;
}

export function TelaPerfil({ navigation }: any) {
  const { styles, palette, isDark, toggleTheme } = useTheme();
  const { usuario, logout, setUsuario, desativarAcessoRapido } = useAuth();
  const [perfil, setPerfil] = useState<any>(null);
  const [form, setForm] = useState({ nome_completo: '', bio: '', valor_hora_base: '' });
  const [enderecos, setEnderecos] = useState<any[]>([]);
  const [estados, setEstados] = useState<any[]>([]);
  const [cidades, setCidades] = useState<any[]>([]);
  const [tiposEndereco, setTiposEndereco] = useState<any[]>([]);
  const [estadoId, setEstadoId] = useState<number | null>(null);
  const [enderecoForm, setEnderecoForm] = useState<any>({ ...ENDERECO_VAZIO });
  const [editandoEnderecoId, setEditandoEnderecoId] = useState<number | null>(null);
  const [mostrarEnderecoForm, setMostrarEnderecoForm] = useState(false);
  const [fotoPrevia, setFotoPrevia] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvandoFoto, setSalvandoFoto] = useState(false);
  const [salvandoEndereco, setSalvandoEndereco] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');

  const carregarEnderecos = useCallback(async () => {
    const lista = listaDaApi(await apiFetch('/api/enderecos/meus'), 'Meus endereços');
    setEnderecos(lista);
    return lista;
  }, []);
  const carregarCidades = useCallback(async (idEstado: number) => {
    const lista = listaDaApi(await apiGetPublic(`/api/cidades/estado/${idEstado}`), 'Cidades')
      .filter((cidade: any) => cidade.ativa !== false && cidade.ativo !== false);
    setCidades(lista);
    return lista;
  }, []);
  const carregar = useCallback(async (refresh = false) => {
    if (refresh) setAtualizando(true); else setCarregando(true);
    setErro('');
    const erros: string[] = [];
    try {
      const dados = usuarioDaResposta(await apiFetch('/api/auth/me'));
      setPerfil(dados);
      setUsuario(dados);
      setForm({
        nome_completo: dados.nome_completo || dados.nome || '',
        bio: dados.bio || '',
        valor_hora_base: dados.valor_hora_base === undefined || dados.valor_hora_base === null ? '' : String(dados.valor_hora_base).replace('.', ','),
      });
      setFotoPrevia(null);
    } catch (e: any) {
      setPerfil(null);
      erros.push(e?.message || 'Não foi possível carregar o perfil');
    }
    try { await carregarEnderecos(); } catch (e: any) { erros.push(e?.message || 'Não foi possível carregar seus endereços'); }
    try {
      const [estadosResposta, tiposResposta] = await Promise.all([apiGetPublic('/api/estados/ativos'), apiGetPublic('/api/tipos-endereco')]);
      setEstados(listaDaApi(estadosResposta, 'Estados').filter((estado: any) => estado.ativo !== false));
      setTiposEndereco(listaDaApi(tiposResposta, 'Tipos de endereço'));
    } catch (e: any) {
      erros.push(e?.message || 'Não foi possível carregar estados e tipos de endereço');
    }
    setErro(erros.join('\n'));
    setCarregando(false);
    setAtualizando(false);
  }, [carregarEnderecos, setUsuario]);

  useEffect(() => { carregar(); }, [carregar]);

  const tipo = tipoDoUsuario(perfil || usuario);
  const fotoAtual = fotoPrevia || perfil?.foto || null;
  const fotoValida = typeof fotoAtual === 'string' && (fotoAtual.startsWith('data:image/') || fotoAtual.startsWith('http://') || fotoAtual.startsWith('https://'));
  const inicial = String(perfil?.nome_completo || perfil?.nome || perfil?.email || 'U').trim().charAt(0).toUpperCase();

  const processarFoto = (resposta: any) => {
    if (resposta?.didCancel) return;
    if (resposta?.errorCode) { setErro(resposta.errorMessage || 'Não foi possível acessar a foto'); return; }
    const asset = resposta?.assets?.[0];
    if (!asset?.base64) { setErro('A foto escolhida não retornou imagem para salvar'); return; }
    setErro('');
    setFotoPrevia(`data:${asset.type || 'image/jpeg'};base64,${asset.base64}`);
  };
  const opcoesFoto = { mediaType: 'photo' as const, quality: 0.7 as const, maxWidth: 1024, maxHeight: 1024, includeBase64: true };
  const escolherFoto = () => { launchImageLibrary(opcoesFoto, processarFoto); };
  const tirarFoto = () => { launchCamera({ ...opcoesFoto, cameraType: 'front' as const }, processarFoto); };

  const salvarFoto = async (foto: string | null) => {
    if (!perfil?.id) return;
    setSalvandoFoto(true); setErro(''); setOk('');
    try {
      await apiPut(`/api/usuarios/${perfil.id}`, { foto });
      const atualizado = { ...perfil, foto };
      setPerfil(atualizado); setUsuario(atualizado); setFotoPrevia(null);
      setOk(foto ? 'Foto de perfil salva.' : 'Foto de perfil removida.');
    } catch (e: any) { setErro(e?.message || 'Erro ao salvar foto'); }
    finally { setSalvandoFoto(false); }
  };

  const salvarPerfil = async () => {
    if (!perfil?.id) return;
    const nome = form.nome_completo.trim();
    if (!nome) { setErro('Informe seu nome completo'); return; }
    const valorHoraTexto = form.valor_hora_base.trim().replace(',', '.');
    const valorHora = valorHoraTexto ? Number(valorHoraTexto) : null;
    if (valorHoraTexto && (!Number.isFinite(valorHora) || Number(valorHora) < 0)) { setErro('Valor por hora inválido'); return; }
    setSalvando(true); setErro(''); setOk('');
    try {
      // A tabela usuarios não tem coluna de telefone; por isso ele não é enviado.
      const resposta = await apiPut(`/api/usuarios/${perfil.id}`, { nome_completo: nome, bio: form.bio.trim() || null, valor_hora_base: valorHora });
      const atualizado = resposta?.data?.id ? { ...perfil, ...resposta.data } : { ...perfil, nome_completo: nome, bio: form.bio.trim() || null, valor_hora_base: valorHora };
      setPerfil(atualizado); setUsuario(atualizado); setOk('Perfil salvo.');
    } catch (e: any) { setErro(e?.message || 'Não foi possível salvar o perfil'); }
    finally { setSalvando(false); }
  };

  const abrirNovoEndereco = () => {
    setEditandoEnderecoId(null); setEstadoId(null); setCidades([]);
    setEnderecoForm({ ...ENDERECO_VAZIO, tipo_endereco_id: Number(tiposEndereco[0]?.id || 0) });
    setMostrarEnderecoForm(true);
  };
  const abrirEditarEndereco = async (endereco: any) => {
    setEditandoEnderecoId(Number(endereco.id));
    setEnderecoForm({
      apelido: endereco.apelido || '', tipo_endereco_id: Number(endereco.tipo_endereco_id ?? endereco.tipoEnderecoId ?? 0),
      cep: endereco.cep || '', logradouro: endereco.logradouro || '', numero: endereco.numero || '',
      bairro: endereco.bairro || '', complemento: endereco.complemento || '', cidade_id: Number(endereco.cidade_id ?? endereco.cidadeId ?? 0),
    });
    setMostrarEnderecoForm(true);
    const idEstado = Number(endereco.cidade?.estado_id ?? endereco.cidade?.estadoId ?? endereco.estado_id ?? 0) || null;
    setEstadoId(idEstado);
    if (idEstado) {
      try { await carregarCidades(idEstado); } catch (e: any) { setErro(e?.message || 'Não foi possível carregar as cidades'); }
    } else setCidades([]);
  };
  const selecionarEstado = async (idEstado: number) => {
    setEstadoId(idEstado);
    setEnderecoForm((atual: any) => ({ ...atual, cidade_id: 0 }));
    setErro('');
    try { await carregarCidades(idEstado); }
    catch (e: any) { setCidades([]); setErro(e?.message || 'Não foi possível carregar as cidades'); }
  };
  const buscarCep = async () => {
    const cep = String(enderecoForm.cep || '').replace(/\D/g, '');
    if (cep.length !== 8) { setErro('Informe um CEP com 8 dígitos'); return; }
    setBuscandoCep(true); setErro('');
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      if (!resposta.ok) throw new Error(`ViaCEP respondeu ${resposta.status}`);
      const dados: any = await resposta.json();
      if (dados.erro) throw new Error('CEP não encontrado no ViaCEP');
      setEnderecoForm((atual: any) => ({ ...atual, cep, logradouro: dados.logradouro || atual.logradouro, bairro: dados.bairro || atual.bairro, complemento: dados.complemento || atual.complemento }));
      const estado = estados.find((item) => String(item.sigla || '').toUpperCase() === String(dados.uf || '').toUpperCase());
      if (!estado) throw new Error('Estado do CEP não está ativo na API');
      setEstadoId(Number(estado.id));
      const listaCidades = await carregarCidades(Number(estado.id));
      const cidade = listaCidades.find((item) => String(item.nome || '').toLowerCase() === String(dados.localidade || '').toLowerCase());
      if (!cidade) throw new Error('Cidade do CEP não está ativa na API; escolha estado e cidade manualmente');
      setEnderecoForm((atual: any) => ({ ...atual, cidade_id: Number(cidade.id) }));
    } catch (e: any) { setErro(e?.message || 'Não foi possível consultar o CEP'); }
    finally { setBuscandoCep(false); }
  };
  const salvarEndereco = async () => {
    if (!enderecoForm.logradouro.trim()) { setErro('Logradouro obrigatório'); return; }
    if (!enderecoForm.cidade_id) { setErro('Cidade obrigatória'); return; }
    if (!enderecoForm.tipo_endereco_id) { setErro('Tipo de endereço obrigatório'); return; }
    setSalvandoEndereco(true); setErro(''); setOk('');
    try {
      const payload = { ...enderecoForm, cep: String(enderecoForm.cep || '').replace(/\D/g, '') };
      if (editandoEnderecoId) await apiPut(`/api/enderecos/${editandoEnderecoId}`, payload);
      else await apiPost('/api/enderecos', { ...payload, ativo: enderecos.length === 0 });
      await carregarEnderecos();
      setMostrarEnderecoForm(false); setEditandoEnderecoId(null); setOk('Endereço salvo.');
    } catch (e: any) { setErro(e?.message || 'Não foi possível salvar o endereço'); }
    finally { setSalvandoEndereco(false); }
  };
  const ativarEndereco = async (endereco: any) => {
    setErro(''); setOk('');
    try {
      await apiPut(`/api/enderecos/${endereco.id}/ativo`, {});
      await carregarEnderecos();
      setOk('Endereço ativo atualizado.');
    } catch (e: any) { setErro(e?.message || 'Não foi possível ativar o endereço'); }
  };
  const desativarRapido = async () => {
    setErro(''); setOk('');
    try { await desativarAcessoRapido(); setOk('Acesso rápido por digital/PIN desativado neste aparelho.'); }
    catch (e: any) { setErro(e?.message || 'Não foi possível desativar o acesso rápido'); }
  };
  const sair = () => {
    Alert.alert('Sair', 'Deseja sair da sua conta neste aparelho?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => { logout(); } },
    ]);
  };
  const atalhos = [
    ...(tipo !== 'CONTRATANTE' ? [{ rota: 'MinhasFuncoes', rotulo: 'Minhas funções', icone: 'tool' }] : []),
    { rota: 'DadosPix', rotulo: 'Dados Pix', icone: 'credit-card' },
    ...(tipo === 'CONTRATANTE' || tipo === 'DUAL' || tipo === 'ADMIN' ? [{ rota: 'Transacoes', rotulo: 'Transações', icone: 'repeat' }] : []),
    ...(tipo === 'FREELA' || tipo === 'DUAL' || tipo === 'ADMIN' ? [{ rota: 'Ganhos', rotulo: 'Ganhos', icone: 'dollar-sign' }] : []),
    { rota: 'CodigoFreela', rotulo: 'Código Freela', icone: 'book-open' },
    { rota: 'Notificacoes', rotulo: 'Notificações', icone: 'bell' },
  ];

  return (
    <TelaBase titulo="Meu Perfil" subtitulo={perfil?.email || usuario?.email || ''} atualizando={atualizando} onAtualizar={() => carregar(true)}>
      <ErrorBox msg={erro} />
      <SuccessBox msg={ok} />
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando seu perfil...</Text>
        </View>
      ) : !perfil ? (
        <View style={styles.card}>
          <Text style={styles.body}>Não foi possível carregar seu perfil da API.</Text>
          <View style={{ marginTop: 12 }}><AppButton title="Tentar de novo" onPress={() => carregar()} /></View>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <View style={[styles.linha, { alignItems: 'flex-start' }]}>
              {fotoValida ? (
                <Image source={{ uri: fotoAtual }} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: palette.border }} accessibilityLabel="Foto de perfil" />
              ) : (
                <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: palette.border, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={[styles.title, styles.chipTextAtivo, { marginBottom: 0 }]}>{inicial}</Text>
                </View>
              )}
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.body, { fontWeight: '900' }]}>{perfil.nome_completo || perfil.nome || 'Sem nome'}</Text>
                <View style={styles.badge}><Text style={styles.badgeText}>{tipo}</Text></View>
                <Text style={styles.caption}>Foto de perfil aparece para o contratante na tela de aceite.</Text>
              </View>
            </View>
            <View style={{ gap: 10, marginTop: 14 }}>
              <AppButton title="Tirar retrato" variant="secondary" onPress={tirarFoto} />
              <AppButton title="Escolher foto" variant="secondary" onPress={escolherFoto} />
              {fotoPrevia ? <AppButton title="Salvar foto" loading={salvandoFoto} onPress={() => salvarFoto(fotoPrevia)} /> : null}
              {perfil.foto ? <AppButton title="Remover foto" variant="danger" loading={salvandoFoto} onPress={() => salvarFoto(null)} /> : null}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={[styles.body, { fontWeight: '900', marginBottom: 12 }]}>Dados do perfil</Text>
            <Text style={styles.label}>Nome completo</Text>
            <TextInput style={styles.input} value={form.nome_completo} onChangeText={(valor) => setForm({ ...form, nome_completo: valor })} placeholder="Seu nome completo" placeholderTextColor={palette.placeholder} />
            <Text style={styles.label}>E-mail</Text>
            <TextInput style={styles.input} value={perfil.email || ''} editable={false} placeholderTextColor={palette.placeholder} />
            <Text style={styles.label}>Bio</Text>
            <TextInput style={styles.textarea} value={form.bio} onChangeText={(valor) => setForm({ ...form, bio: valor })} placeholder="Conte sua experiência" placeholderTextColor={palette.placeholder} multiline />
            <Text style={styles.label}>Valor por hora (R$)</Text>
            <TextInput style={styles.input} value={form.valor_hora_base} onChangeText={(valor) => setForm({ ...form, valor_hora_base: valor.replace(/[^\d,]/g, '') })} placeholder="Ex: 25,00" placeholderTextColor={palette.placeholder} keyboardType="decimal-pad" />
            <AppButton title="Salvar perfil" loading={salvando} onPress={salvarPerfil} />
          </View>

          <View style={styles.card}>
            <View style={[styles.linha, { justifyContent: 'space-between', marginBottom: 12 }]}>
              <Text style={[styles.body, { flex: 1, fontWeight: '900' }]}>Meus endereços</Text>
              <TouchableOpacity onPress={abrirNovoEndereco} accessibilityRole="button" accessibilityLabel="Cadastrar endereço" style={styles.chip}>
                <Icone nome="plus" tamanho={20} cor={palette.link} />
              </TouchableOpacity>
            </View>
            {enderecos.length === 0 ? <Text style={styles.bodySmall}>Nenhum endereço cadastrado.</Text> : enderecos.map((endereco: any) => (
              <View key={String(endereco.id)} style={styles.cardSmall}>
                <View style={[styles.linha, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                  <Text style={[styles.body, { flex: 1, fontWeight: '900' }]}>{endereco.apelido || endereco.tipo_nome || 'Endereço'}</Text>
                  {endereco.ativo ? <View style={styles.badge}><Text style={styles.badgeText}>ATIVO</Text></View> : null}
                </View>
                <Text style={[styles.bodySmall, { marginTop: 8 }]}>{endereco.endereco_completo || [endereco.logradouro, endereco.numero, endereco.bairro].filter(Boolean).join(', ')}</Text>
                <Text style={styles.caption}>{[endereco.cidade?.nome || endereco.cidade_nome, endereco.cidade?.estado || endereco.estado_sigla].filter(Boolean).join(' / ')}{endereco.cep ? ` • CEP: ${endereco.cep}` : ''}</Text>
                <View style={[styles.linha, { flexWrap: 'wrap', marginTop: 12 }]}>
                  {!endereco.ativo ? (
                    <TouchableOpacity onPress={() => ativarEndereco(endereco)} style={styles.chip} accessibilityRole="button"><Text style={styles.chipText}>Ativar</Text></TouchableOpacity>
                  ) : null}
                  <TouchableOpacity onPress={() => abrirEditarEndereco(endereco)} style={styles.chip} accessibilityRole="button"><Text style={styles.chipText}>Editar</Text></TouchableOpacity>
                </View>
              </View>
            ))}
            {mostrarEnderecoForm ? (
              <View style={{ marginTop: 8 }}>
                <Text style={[styles.body, { fontWeight: '900', marginBottom: 12 }]}>{editandoEnderecoId ? 'Editar endereço' : 'Cadastrar endereço'}</Text>
                <Text style={styles.label}>Apelido</Text>
                <TextInput style={styles.input} value={enderecoForm.apelido} onChangeText={(valor) => setEnderecoForm({ ...enderecoForm, apelido: valor })} placeholder="Casa, Trabalho" placeholderTextColor={palette.placeholder} />
                <Text style={styles.label}>Tipo</Text>
                <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
                  {tiposEndereco.map((tipoEndereco: any) => (
                    <TouchableOpacity key={String(tipoEndereco.id)} onPress={() => setEnderecoForm({ ...enderecoForm, tipo_endereco_id: Number(tipoEndereco.id) })} style={Number(enderecoForm.tipo_endereco_id) === Number(tipoEndereco.id) ? styles.chipAtivo : styles.chip} accessibilityRole="button">
                      <Text style={Number(enderecoForm.tipo_endereco_id) === Number(tipoEndereco.id) ? styles.chipTextAtivo : styles.chipText}>{tipoEndereco.nome}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>CEP</Text>
                <View style={[styles.linha, { alignItems: 'flex-start', marginBottom: 12 }]}>
                  <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={enderecoForm.cep} onChangeText={(valor) => setEnderecoForm({ ...enderecoForm, cep: valor })} placeholder="38400-000" placeholderTextColor={palette.placeholder} keyboardType="numeric" />
                  <TouchableOpacity onPress={buscarCep} disabled={buscandoCep} style={styles.chip} accessibilityRole="button" accessibilityLabel="Buscar CEP">
                    {buscandoCep ? <ActivityIndicator color={palette.link} /> : <Icone nome="search" tamanho={20} cor={palette.link} />}
                  </TouchableOpacity>
                </View>
                <Text style={styles.label}>Estado *</Text>
                <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
                  {estados.map((estado: any) => (
                    <TouchableOpacity key={String(estado.id)} onPress={() => selecionarEstado(Number(estado.id))} style={estadoId === Number(estado.id) ? styles.chipAtivo : styles.chip} accessibilityRole="button">
                      <Text style={estadoId === Number(estado.id) ? styles.chipTextAtivo : styles.chipText}>{estado.sigla}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>Cidade *</Text>
                {cidades.length === 0 ? <Text style={[styles.bodySmall, { marginBottom: 12 }]}>Escolha um estado para carregar as cidades.</Text> : (
                  <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
                    {cidades.map((cidade: any) => (
                      <TouchableOpacity key={String(cidade.id)} onPress={() => setEnderecoForm({ ...enderecoForm, cidade_id: Number(cidade.id) })} style={Number(enderecoForm.cidade_id) === Number(cidade.id) ? styles.chipAtivo : styles.chip} accessibilityRole="button">
                        <Text style={Number(enderecoForm.cidade_id) === Number(cidade.id) ? styles.chipTextAtivo : styles.chipText}>{cidade.nome}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                <Text style={styles.label}>Logradouro *</Text>
                <TextInput style={styles.input} value={enderecoForm.logradouro} onChangeText={(valor) => setEnderecoForm({ ...enderecoForm, logradouro: valor })} placeholder="Rua / Avenida" placeholderTextColor={palette.placeholder} />
                <Text style={styles.label}>Número</Text>
                <TextInput style={styles.input} value={enderecoForm.numero} onChangeText={(valor) => setEnderecoForm({ ...enderecoForm, numero: valor })} placeholder="Número" placeholderTextColor={palette.placeholder} />
                <Text style={styles.label}>Bairro</Text>
                <TextInput style={styles.input} value={enderecoForm.bairro} onChangeText={(valor) => setEnderecoForm({ ...enderecoForm, bairro: valor })} placeholder="Bairro" placeholderTextColor={palette.placeholder} />
                <Text style={styles.label}>Complemento</Text>
                <TextInput style={styles.input} value={enderecoForm.complemento} onChangeText={(valor) => setEnderecoForm({ ...enderecoForm, complemento: valor })} placeholder="Apto, bloco" placeholderTextColor={palette.placeholder} />
                <View style={{ gap: 10 }}>
                  <AppButton title="Salvar endereço" loading={salvandoEndereco} onPress={salvarEndereco} />
                  <AppButton title="Cancelar" variant="secondary" onPress={() => { setMostrarEnderecoForm(false); setEditandoEnderecoId(null); }} />
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={[styles.body, { fontWeight: '900', marginBottom: 12 }]}>Atalhos</Text>
            {atalhos.map((atalho) => (
              <TouchableOpacity key={atalho.rota} onPress={() => navigation.navigate(atalho.rota)} style={[styles.linha, { paddingVertical: 12 }]} accessibilityRole="button" accessibilityLabel={atalho.rotulo}>
                <Icone nome={atalho.icone} tamanho={24} cor={palette.link} />
                <Text style={[styles.body, { flex: 1 }]}>{atalho.rotulo}</Text>
                <Icone nome="chevron-right" tamanho={22} cor={palette.subtitle} />
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.card}>
            <TouchableOpacity onPress={toggleTheme} style={[styles.linha, { paddingVertical: 8 }]} accessibilityRole="button" accessibilityLabel={isDark ? 'Usar tema claro' : 'Usar tema escuro'}>
              <Icone nome={isDark ? 'sun' : 'moon'} tamanho={24} cor={palette.link} />
              <Text style={[styles.body, { flex: 1 }]}>{isDark ? 'Tema claro' : 'Tema escuro'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={desativarRapido} style={[styles.linha, { paddingVertical: 12 }]} accessibilityRole="button" accessibilityLabel="Desativar acesso rápido">
              <Icone nome="lock" tamanho={24} cor={palette.link} />
              <Text style={[styles.body, { flex: 1 }]}>Desativar acesso rápido</Text>
            </TouchableOpacity>
            <View style={{ marginTop: 8 }}><AppButton title="Sair" variant="danger" onPress={sair} /></View>
          </View>
        </>
      )}
    </TelaBase>
  );
}

export default TelaPerfil;
