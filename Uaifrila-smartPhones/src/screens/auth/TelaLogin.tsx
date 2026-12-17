import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../../context/ThemeContext';
import { Logo } from '../../components/Logo';
import { ErrorBox } from '../../components/AppButton';
import { apiGetPublic } from '../../services/api';

// Login NOVO MODELO: so e-mail. SEM botao de digital/PIN e SEM biometria
// (removido a pedido do usuario). CTA na barra inferior fixa.
export function TelaLogin({ navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const [email, setEmail] = useState(''); const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const enviar = async () => {
    if (carregando) return; // toque duplo: nao dispara 2 pedidos de codigo
    if (!email.includes('@')) { setErro('Informe um e-mail valido'); return; }
    setCarregando(true); setErro('');
    try {
      await apiGetPublic('/api/auth/solicitar-codigo', { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), tipo: 'login' }) });
      navigation.navigate('Codigo', { email: email.trim().toLowerCase(), tipo: 'login' });
    } catch (e: any) { setErro(e.message); } finally { setCarregando(false); }
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
        <Logo />
        <Text style={[styles.title, { textAlign: 'center', marginTop: 12 }]}>Login — Apenas E-mail</Text>
        <Text style={[styles.subtitle, { textAlign: 'center' }]}>Sem senha. Codigo de 6 digitos por e-mail, valido 5 min.</Text>
        <ErrorBox msg={erro} />
        <Text style={styles.label}>Email *</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType='email-address' autoCapitalize='none' placeholder='seu@email.com' accessibilityLabel='E-mail cadastrado' />
        <TouchableOpacity onPress={() => navigation.navigate('Cadastro')} style={{ alignItems: 'center', marginTop: 16 }}>
          <Text style={styles.linkText}>Nao tenho cadastro — Criar conta</Text>
        </TouchableOpacity>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
        <TouchableOpacity onPress={enviar} disabled={carregando} style={[styles.buttonPrimary, carregando ? { opacity: 0.6 } : null]}>
          {carregando ? <ActivityIndicator color='#fff' /> : <Text style={styles.buttonPrimaryText}>Enviar codigo</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}
