import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { TelaBase } from '../../components/TelaBase';
import { AppButton, ErrorBox, SuccessBox } from '../../components/AppButton';
import { Logo } from '../../components/Logo';
import { apiGetPublic } from '../../services/api';

// Login igual ao frontend web (Login.tsx): só e-mail, sem senha.
// POST /api/auth/solicitar-codigo { email, tipo: 'login' } e segue para
// a tela do código de 6 dígitos. O acesso rápido por digital/PIN tem
// tela própria (TelaBloqueio) quando já foi ativado.
export function TelaLogin({ navigation, route }: any) {
  const { styles, palette } = useTheme();
  const { erroSessao } = useAuth();
  const insets = useSafeAreaInsets();
  const aviso: string = route?.params?.aviso || '';
  const [email, setEmail] = useState<string>(route?.params?.email || '');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const enviar = async () => {
    if (carregando) return;
    const emailNorm = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      setErro('Informe um e-mail válido');
      return;
    }
    setCarregando(true);
    setErro('');
    try {
      await apiGetPublic('/api/auth/solicitar-codigo', {
        method: 'POST',
        body: JSON.stringify({ email: emailNorm, tipo: 'login' }),
      });
      navigation.navigate('Codigo', { email: emailNorm, tipo: 'login' });
    } catch (e: any) {
      setErro(e?.message || 'Erro ao enviar o código');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <TelaBase
      navigation={navigation}
      voltar
      rodape={(
        <View style={[styles.barraInferior, { paddingBottom: 12 + insets.bottom }]}>
          <AppButton
            title={carregando ? 'Enviando código…' : 'Enviar código por e-mail'}
            loading={carregando}
            onPress={enviar}
          />
        </View>
      )}>
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <Logo />
      </View>
      <Text style={[styles.title, { textAlign: 'center' }]}>Login — Apenas e-mail</Text>
      <Text style={[styles.subtitle, { textAlign: 'center' }]}>
        Sem senha. Código de 6 dígitos por e-mail, válido por 5 minutos.
      </Text>
      <SuccessBox msg={aviso} />
      <ErrorBox msg={erro || erroSessao} />
      <Text style={styles.label}>E-mail cadastrado *</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        placeholder="seu@email.com"
        placeholderTextColor={palette.placeholder}
        accessibilityLabel="E-mail cadastrado"
        returnKeyType="send"
        onSubmitEditing={enviar}
      />
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => navigation.navigate('Cadastro')}
        style={{ alignItems: 'center', paddingVertical: 12 }}>
        <Text style={styles.linkText}>Não tenho cadastro — Criar conta</Text>
      </TouchableOpacity>
    </TelaBase>
  );
}
