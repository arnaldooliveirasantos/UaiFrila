import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { Icone } from '../../components/Icone';
import { apiDelete, apiFetch, apiPost } from '../../services/api';
import { formatarCNPJ, formatarCPF } from '../../utils/mascaras';

const TIPOS = ['CPF', 'CNPJ', 'EMAIL', 'TELEFONE', 'ALEATORIA'];
const FORM_VAZIO = { tipo_chave: 'CPF', chave_pix: '', nome_titular: '', cpf_cnpj_titular: '', banco: '', agencia: '', conta: '', tipo_conta: 'CORRENTE' };

function formatarDocumento(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 14);
  return digitos.length > 11 ? formatarCNPJ(digitos) : formatarCPF(digitos);
}

export function TelaDadosPix({ navigation }: any) {
  const { styles, palette } = useTheme();
  const [form, setForm] = useState<any>({ ...FORM_VAZIO });
  const [temPix, setTemPix] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [pendenteTerceiro, setPendenteTerceiro] = useState(false);
  const [motivoTerceiro, setMotivoTerceiro] = useState('');
  const [tokenValidacao, setTokenValidacao] = useState('');
  const [enviandoCodigo, setEnviandoCodigo] = useState(false);
  const [confirmandoCodigo, setConfirmandoCodigo] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const resposta = await apiFetch('/api/usuario/pix');
        if (!resposta || !('data' in resposta)) throw new Error('API de Pix retornou dados incompletos');
        const pix = resposta.data;
        if (pix?.id || pix?.chave_pix) {
          setTemPix(true);
          setForm({
            tipo_chave: pix.tipo_chave || 'CPF', chave_pix: pix.chave_pix || '', nome_titular: pix.nome_titular || '',
            cpf_cnpj_titular: String(pix.cpf_cnpj_titular || '').replace(/\D/g, ''), banco: pix.banco || '',
            agencia: pix.agencia || '', conta: pix.conta || '', tipo_conta: pix.tipo_conta || 'CORRENTE',
          });
        } else {
          setTemPix(false);
          setForm({ ...FORM_VAZIO });
        }
      } catch (e: any) {
        setErro(e?.message || 'Não foi possível carregar seus dados PIX');
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  const salvar = async () => {
    setSalvando(true);
    setErro('');
    setOk('');
    try {
      const resposta = await apiPost('/api/usuario/pix', form);
      const pix = resposta?.pix || resposta?.data;
      if (pix?.pendente_validacao) {
        setPendenteTerceiro(true);
        setOk('Código de confirmação enviado para seu e-mail. Digite o código abaixo.');
        return;
      }
      if (!pix) throw new Error('API de Pix retornou dados incompletos');
      setForm({
        tipo_chave: pix.tipo_chave, chave_pix: pix.chave_pix, nome_titular: pix.nome_titular,
        cpf_cnpj_titular: String(pix.cpf_cnpj_titular || '').replace(/\D/g, ''), banco: pix.banco || '',
        agencia: pix.agencia || '', conta: pix.conta || '', tipo_conta: pix.tipo_conta || 'CORRENTE',
      });
      setTemPix(true);
      setOk('Dados PIX salvos. É para essa chave que seus trampos serão pagos.');
    } catch (e: any) {
      const mensagem = e?.message || 'Não foi possível salvar os dados PIX';
      if (mensagem.includes('Pix de terceiro') || e?.status === 409) {
        setPendenteTerceiro(true);
        setMotivoTerceiro(mensagem);
        setErro(mensagem + ' — confirme abaixo que é de outra pessoa e toque em Enviar código.');
      } else {
        setErro(mensagem);
      }
    } finally {
      setSalvando(false);
    }
  };

  const enviarCodigoTerceiro = async () => {
    setEnviandoCodigo(true);
    setErro('');
    setOk('');
    try {
      const resposta = await apiPost('/api/usuario/pix', { ...form, confirmar_uso_terceiro: true });
      if (resposta?.pix?.pendente_validacao || resposta?.data?.pendente_validacao) {
        setOk('Código enviado para seu e-mail. Digite o código abaixo.');
      } else {
        throw new Error('A API não confirmou o envio do código de validação');
      }
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível enviar o código');
    } finally {
      setEnviandoCodigo(false);
    }
  };

  const confirmarCodigo = async () => {
    setConfirmandoCodigo(true);
    setErro('');
    try {
      await apiPost('/api/usuario/pix/validar', { token: tokenValidacao });
      setOk('Pix de terceiro confirmado. Toque em Salvar dados PIX de novo para concluir.');
      setPendenteTerceiro(false);
      setTokenValidacao('');
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível confirmar o código');
    } finally {
      setConfirmandoCodigo(false);
    }
  };

  const excluir = () => {
    Alert.alert('Remover dados PIX', 'Remover seus dados PIX?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover', style: 'destructive', onPress: async () => {
          setRemovendo(true);
          setErro('');
          setOk('');
          try {
            await apiDelete('/api/usuario/pix');
            setForm({ ...FORM_VAZIO });
            setTemPix(false);
            setOk('Dados PIX removidos.');
          } catch (e: any) {
            setErro(e?.message || 'Não foi possível remover os dados PIX');
          } finally {
            setRemovendo(false);
          }
        },
      },
    ]);
  };

  const campo = (rotulo: string, chave: string, props: any = {}) => (
    <View>
      <Text style={styles.label}>{rotulo}</Text>
      <TextInput
        style={styles.input}
        value={String(form[chave] || '')}
        onChangeText={(valor) => setForm({ ...form, [chave]: valor })}
        placeholderTextColor={palette.placeholder}
        {...props}
      />
    </View>
  );

  return (
    <TelaBase titulo="Meus Dados PIX" subtitulo="Para receber o pagamento dos trampos realizados. 1 chave ativa por usuário." navigation={navigation} voltar>
      <ErrorBox msg={erro} />
      <SuccessBox msg={ok} />
      {carregando ? (
        <View style={[styles.card, { alignItems: 'center', gap: 12 }]}>
          <ActivityIndicator color={palette.accent} />
          <Text style={styles.body}>Carregando dados PIX...</Text>
        </View>
      ) : (
        <>
          {!temPix ? (
            <View style={styles.cardSmall}>
              <View style={styles.badge}><Text style={styles.badgeText}>Sem chave PIX</Text></View>
              <Text style={[styles.bodySmall, { marginTop: 10 }]}>Você ainda não cadastrou sua chave PIX. Preencha abaixo — sem ela você não recebe os trampos.</Text>
            </View>
          ) : null}
          <View style={styles.card}>
            <Text style={styles.label}>Tipo da chave *</Text>
            <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
              {TIPOS.map((tipo) => (
                <TouchableOpacity key={tipo} onPress={() => setForm({ ...form, tipo_chave: tipo })} style={form.tipo_chave === tipo ? styles.chipAtivo : styles.chip} accessibilityRole="button">
                  <Text style={form.tipo_chave === tipo ? styles.chipTextAtivo : styles.chipText}>{tipo}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {campo('Chave PIX *', 'chave_pix', { placeholder: form.tipo_chave === 'EMAIL' ? 'voce@email.com' : form.tipo_chave === 'CPF' ? '00000000000' : 'Sua chave', autoCapitalize: 'none' })}
            {campo('Nome do titular *', 'nome_titular', { placeholder: 'Nome igual ao da conta' })}
            <View>
              <Text style={styles.label}>CPF/CNPJ do titular</Text>
              <TextInput
                style={styles.input}
                value={formatarDocumento(form.cpf_cnpj_titular || '')}
                onChangeText={(valor) => setForm({ ...form, cpf_cnpj_titular: valor.replace(/\D/g, '').slice(0, 14) })}
                placeholder="Só números"
                placeholderTextColor={palette.placeholder}
                keyboardType="numeric"
              />
            </View>
            {campo('Banco', 'banco', { placeholder: 'Ex: Nubank, Caixa, Banco do Brasil' })}
            {campo('Agência', 'agencia', { placeholder: '0000', keyboardType: 'numeric' })}
            {campo('Conta', 'conta', { placeholder: '000000-0' })}
            <Text style={styles.label}>Tipo da conta</Text>
            <View style={[styles.linha, { flexWrap: 'wrap', marginBottom: 12 }]}>
              {[{ chave: 'CORRENTE', rotulo: 'Corrente' }, { chave: 'POUPANCA', rotulo: 'Poupança' }].map((item) => (
                <TouchableOpacity key={item.chave} onPress={() => setForm({ ...form, tipo_conta: item.chave })} style={form.tipo_conta === item.chave ? styles.chipAtivo : styles.chip} accessibilityRole="button">
                  <Text style={form.tipo_conta === item.chave ? styles.chipTextAtivo : styles.chipText}>{item.rotulo}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {pendenteTerceiro ? (
              <View style={styles.cardSmall}>
                <View style={[styles.linha, { alignItems: 'flex-start' }]}>
                  <Icone nome="alert-triangle" tamanho={22} cor={palette.danger} />
                  <Text style={[styles.bodySmall, { flex: 1 }]}>Esta chave é de outra pessoa{motivoTerceiro ? ` (${motivoTerceiro})` : ''}. Confirme que você quer usá-la e valide por e-mail.</Text>
                </View>
                <View style={{ gap: 10, marginTop: 12 }}>
                  <AppButton title="Enviar código por e-mail" variant="secondary" loading={enviandoCodigo} onPress={enviarCodigoTerceiro} />
                  <TextInput
                    style={[styles.input, { marginBottom: 0 }]}
                    value={tokenValidacao}
                    onChangeText={(valor) => setTokenValidacao(valor.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Código de 6 dígitos"
                    placeholderTextColor={palette.placeholder}
                    keyboardType="numeric"
                  />
                  <AppButton title="Confirmar código" loading={confirmandoCodigo} disabled={tokenValidacao.length !== 6} onPress={confirmarCodigo} />
                </View>
              </View>
            ) : null}
            <View style={{ gap: 10 }}>
              <AppButton title="Salvar dados PIX" loading={salvando} onPress={salvar} />
              {temPix ? <AppButton title="Remover" variant="danger" loading={removendo} onPress={excluir} /> : null}
            </View>
          </View>
        </>
      )}
    </TelaBase>
  );
}

export default TelaDadosPix;
