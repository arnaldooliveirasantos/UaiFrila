import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { apiGetPublic } from '../../services/api';

// Validação do código de 6 dígitos, mesmos payloads do frontend web
// (ValidacaoCodigo.tsx):
// - validar: POST /api/auth/validar-codigo { email, codigo, tipo,
//   dadosCadastro + campos espalhados } (só no cadastro)
// - reenviar: POST /api/auth/reenviar-codigo { email, tipo, dadosCadastro? }
// - cancelar cadastro: POST /api/auth/cancelar-cadastro { email, codigo }
// Login validado entra direto (login() do AuthContext; o RootNavigator
// troca para as abas). Cadastro validado volta para o Login com aviso,
// igual ao web (não entra logado).
const VALIDADE_SEGUNDOS = 300; // 5 min, igual ao web
const REENVIAR_APOS_SEGUNDOS = 60; // web libera reenvio com tempoRestante <= 240

function formatarTempo(segundos: number): string {
  const s = Math.max(0, segundos);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function TelaCodigo({ route, navigation }: any) {
  const { styles, palette } = useTheme();
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const email: string = route?.params?.email || '';
  const tipo: 'login' | 'cadastro' = route?.params?.tipo === 'cadastro' ? 'cadastro' : 'login';
  const dadosCadastro: any = route?.params?.dadosCadastro;

  const [digitos, setDigitos] = useState<string[]>(() => {
    const inicial = String(route?.params?.codigo || '').replace(/\D/g, '').slice(0, 6);
    return Array.from({ length: 6 }, (_, i) => inicial[i] || '');
  });
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);
  const [tentativas, setTentativas] = useState(0);
  const [tempoRestante, setTempoRestante] = useState(VALIDADE_SEGUNDOS);
  const refs = useRef<Array<TextInput | null>>([]);
  const codigo = digitos.join('');

  useEffect(() => {
    const t = setInterval(() => setTempoRestante((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const trocar = (i: number, valor: string) => {
    const limpo = valor.replace(/\D/g, '');
    if (limpo.length > 1) {
      // Colou o código inteiro: distribui nas caixinhas a partir da atual.
      setDigitos((old) => {
        const novo = [...old];
        limpo.slice(0, 6 - i).split('').forEach((d, k) => { novo[i + k] = d; });
        return novo;
      });
      refs.current[Math.min(i + limpo.length, 5)]?.focus();
      return;
    }
    setDigitos((old) => {
      const novo = [...old];
      novo[i] = limpo;
      return novo;
    });
    if (limpo && i < 5) refs.current[i + 1]?.focus();
  };

  const apagar = (i: number, key: string) => {
    if (key === 'Backspace' && !digitos[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const validar = async () => {
    if (carregando) return;
    if (!email) { setErro('E-mail não informado. Volte e informe o e-mail novamente.'); return; }
    if (codigo.length !== 6) { setErro('Digite os 6 dígitos do código'); return; }
    setCarregando(true);
    setErro('');
    setSucesso('');
    try {
      const resposta = await apiGetPublic('/api/auth/validar-codigo', {
        method: 'POST',
        body: JSON.stringify({
          email,
          codigo,
          tipo,
          ...(tipo === 'cadastro' && dadosCadastro
            ? { dadosCadastro, ...dadosCadastro }
            : {}),
        }),
      });
      if (tipo === 'cadastro') {
        navigation.navigate('Login', {
          email,
          aviso: 'Cadastro confirmado! Entre com seu e-mail para receber o código de acesso.',
        });
        return;
      }
      await login(resposta);
      // Sem navegar: o RootNavigator mostra as abas a partir do AuthContext.
    } catch (e: any) {
      const novasTentativas = tentativas + 1;
      setTentativas(novasTentativas);
      setErro(novasTentativas >= 5
        ? 'Muitas tentativas. Solicite um novo código.'
        : e?.message || 'Código inválido');
    } finally {
      setCarregando(false);
    }
  };

  const podeReenviar = tempoRestante <= VALIDADE_SEGUNDOS - REENVIAR_APOS_SEGUNDOS;
  const reenviar = async () => {
    if (reenviando || !podeReenviar) return;
    if (!email) { setErro('E-mail não informado. Volte e informe o e-mail novamente.'); return; }
    setReenviando(true);
    setErro('');
    setSucesso('');
    try {
      await apiGetPublic('/api/auth/reenviar-codigo', {
        method: 'POST',
        body: JSON.stringify({
          email,
          tipo,
          ...(tipo === 'cadastro' && dadosCadastro ? { dadosCadastro } : {}),
        }),
      });
      setSucesso('Novo código enviado! Verifique seu e-mail.');
      setTempoRestante(VALIDADE_SEGUNDOS);
      setTentativas(0);
      setDigitos(['', '', '', '', '', '']);
      refs.current[0]?.focus();
    } catch (e: any) {
      setErro(e?.message || 'Erro ao reenviar o código');
    } finally {
      setReenviando(false);
    }
  };

  const cancelarCadastro = async () => {
    if (cancelando) return;
    if (!email) { setErro('E-mail não informado. Volte e informe o e-mail novamente.'); return; }
    if (codigo.length !== 6) {
      setErro('Digite o código de 6 dígitos para confirmar o cancelamento do cadastro');
      return;
    }
    setCancelando(true);
    setErro('');
    try {
      await apiGetPublic('/api/auth/cancelar-cadastro', {
        method: 'POST',
        body: JSON.stringify({ email, codigo }),
      });
      navigation.navigate('Login', {
        aviso: 'Cadastro cancelado. Seus dados foram apagados e você pode cadastrar novamente.',
      });
    } catch (e: any) {
      // Sem silêncio: se a API recusar, o erro aparece e nada é dado como cancelado.
      setErro(e?.message || 'Erro ao cancelar o cadastro');
      setConfirmarCancelamento(false);
    } finally {
      setCancelando(false);
    }
  };

  return (
    <TelaBase
      navigation={navigation}
      voltar
      titulo="Código de 6 dígitos"
      subtitulo={email
        ? `Enviamos para ${email}. Válido por ${formatarTempo(tempoRestante)}.`
        : 'E-mail não informado. Volte e informe o e-mail novamente.'}
      rodape={(
        <View style={[styles.barraInferior, { paddingBottom: 12 + insets.bottom }]}>
          <AppButton
            title={carregando ? 'Validando…' : tipo === 'cadastro' ? 'Confirmar cadastro' : 'Validar e entrar'}
            loading={carregando}
            disabled={codigo.length !== 6}
            onPress={validar}
          />
        </View>
      )}>
      <SuccessBox msg={sucesso} />
      <ErrorBox msg={erro} />
      {tempoRestante === 0 && (
        <ErrorBox msg="O código expirou. Toque em Reenviar código para receber um novo." />
      )}
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between', marginTop: 8, marginBottom: 8 }}>
        {digitos.map((d, i) => (
          <TextInput
            key={i}
            ref={(r) => { refs.current[i] = r; }}
            style={[styles.input, {
              flex: 1, minWidth: 44, textAlign: 'center',
              fontSize: 22, fontWeight: '900', marginBottom: 0, paddingHorizontal: 0,
            }]}
            value={d}
            onChangeText={(v) => trocar(i, v)}
            onKeyPress={({ nativeEvent }) => apagar(i, nativeEvent.key)}
            keyboardType="number-pad"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            textContentType={i === 0 ? 'oneTimeCode' : 'none'}
            placeholder="•"
            placeholderTextColor={palette.placeholder}
            accessibilityLabel={`Dígito ${i + 1} do código`}
          />
        ))}
      </View>
      {tentativas > 0 && (
        <Text style={[styles.caption, { textAlign: 'center', marginBottom: 8 }]}>
          Tentativas com código inválido: {tentativas}
        </Text>
      )}
      <TouchableOpacity
        accessibilityRole="button"
        disabled={reenviando || !podeReenviar}
        onPress={reenviar}
        style={{ alignItems: 'center', paddingVertical: 12, opacity: podeReenviar ? 1 : 0.55 }}>
        <Text style={styles.linkText}>
          {reenviando
            ? 'Reenviando…'
            : podeReenviar
              ? 'Reenviar código'
              : `Reenviar código em ${formatarTempo(tempoRestante - (VALIDADE_SEGUNDOS - REENVIAR_APOS_SEGUNDOS))}`}
        </Text>
      </TouchableOpacity>

      {tipo === 'cadastro' && !confirmarCancelamento && (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setConfirmarCancelamento(true)}
          style={{ alignItems: 'center', paddingVertical: 12 }}>
          <Text style={[styles.linkText, { color: palette.danger }]}>Cancelar cadastro</Text>
        </TouchableOpacity>
      )}
      {tipo === 'cadastro' && confirmarCancelamento && (
        <View style={styles.card}>
          <Text style={styles.body}>
            Tem certeza? Seus dados serão apagados e o e-mail e o CPF serão liberados
            para um novo cadastro. Para confirmar, o código de 6 dígitos acima precisa
            estar preenchido.
          </Text>
          <View style={{ gap: 12, marginTop: 12 }}>
            <AppButton
              title={cancelando ? 'Cancelando…' : 'Sim, cancelar meu cadastro'}
              variant="danger"
              loading={cancelando}
              onPress={cancelarCadastro}
            />
            <AppButton
              title="Não cancelar, voltar"
              variant="secondary"
              disabled={cancelando}
              onPress={() => setConfirmarCancelamento(false)}
            />
          </View>
        </View>
      )}
    </TelaBase>
  );
}
