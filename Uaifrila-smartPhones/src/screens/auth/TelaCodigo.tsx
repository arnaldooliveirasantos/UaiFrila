import React, { useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../../context/ThemeContext';
import { ErrorBox } from '../../components/AppButton';
import { apiGetPublic } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// Codigo NOVO MODELO: 6 caixinhas de digito com avanco automatico,
// "Reenviar codigo" como link de texto, CTA na barra inferior fixa.
export function TelaCodigo({ route, navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const { email, tipo } = route?.params ?? {};
  const [digitos, setDigitos] = useState<string[]>(['', '', '', '', '', '']);
  const [erro, setErro] = useState(''); const [carregando, setCarregando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const { login } = useAuth();
  const refs = useRef<any[]>([]);
  const codigo = digitos.join('');
  const trocar = (i: number, v: string) => {
    const d = v.replace(/\D/g, '').slice(-1);
    setDigitos((old) => { const n = [...old]; n[i] = d; return n; });
    if (d && i < 5) refs.current[i + 1]?.focus();
  };
  const apagar = (i: number, key: string) => {
    if (key === 'Backspace' && !digitos[i] && i > 0) refs.current[i - 1]?.focus();
  };
  const validar = async () => {
    if (carregando) return; // toque duplo
    if (!email) { setErro('Sessao expirada. Volte e informe o e-mail novamente.'); return; }
    if (codigo.length !== 6) { setErro('Digite os 6 digitos'); return; }
    setCarregando(true); setErro('');
    try {
      const d = await apiGetPublic('/api/auth/validar-codigo', { method: 'POST', body: JSON.stringify({ email, tipo, codigo }) });
      if (tipo === 'cadastro') { navigation.navigate('Login'); return; }
      await login(d);
      // Nao navega: o RootNavigator mostra as abas a partir do estado do AuthContext.
    } catch (e: any) { setErro(e.message); } finally { setCarregando(false); }
  };
  const reenviar = async () => {
    if (reenviando) return;
    setReenviando(true); setErro('');
    try { await apiGetPublic('/api/auth/solicitar-codigo', { method: 'POST', body: JSON.stringify({ email, tipo }) }); }
    catch (e: any) { setErro(e.message); } finally { setReenviando(false); }
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
        <Text style={styles.title}>Codigo de 6 digitos</Text>
        <Text style={styles.subtitle}>Enviamos para {email}. Valido por 5 min.</Text>
        <ErrorBox msg={erro} />
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 8 }}>
          {digitos.map((d, i) => (
            <TextInput key={i} ref={(r) => { refs.current[i] = r; }} style={[styles.input, { width: 48, textAlign: 'center', fontSize: 20, fontWeight: '900', marginBottom: 0 }]} value={d} onChangeText={(v) => trocar(i, v)} onKeyPress={({ nativeEvent }) => apagar(i, nativeEvent.key)} keyboardType='number-pad' maxLength={1} accessibilityLabel={`Digito ${i + 1}`} />
          ))}
        </View>
        <TouchableOpacity onPress={reenviar} style={{ alignItems: 'center', marginTop: 16 }}>
          <Text style={styles.linkText}>{reenviando ? 'Reenviando...' : 'Reenviar codigo'}</Text>
        </TouchableOpacity>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
        <TouchableOpacity onPress={validar} disabled={carregando} style={[styles.buttonPrimary, carregando ? { opacity: 0.6 } : null]}>
          {carregando ? <ActivityIndicator color='#fff' /> : <Text style={styles.buttonPrimaryText}>Validar</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}
