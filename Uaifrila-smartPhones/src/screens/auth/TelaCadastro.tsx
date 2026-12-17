import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../../context/ThemeContext';
import { ErrorBox } from '../../components/AppButton';
import { apiGetPublic } from '../../services/api';
import { UsuarioService } from '../../services/UsuarioService';
const TIPOS = [
  { k: 'FREELA', label: 'Freela — Quero trampar' },
  { k: 'CONTRATANTE', label: 'Contratante — Quero contratar' },
  { k: 'DUAL', label: 'Dual — Trampar e contratar' },
];
// Cadastro NOVO MODELO: 3 passos com indicador de progresso.
// CTA na barra inferior fixa (Voltar link + Continuar/Criar conta).
export function TelaCadastro({ navigation }: any) {
  const { styles, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { visivel, onScroll } = useMostrarAoArrastar();
  const [etapa, setEtapa] = useState(0);
  const [tipo, setTipo] = useState('FREELA');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const proximo = () => {
    if (etapa === 1 && (!nome.trim() || !email.includes('@'))) { setErro('Informe nome e e-mail valido'); return; }
    setErro(''); setEtapa((e) => e + 1);
  };
  const enviar = async () => {
    if (carregando) return; // toque duplo
    setCarregando(true); setErro('');
    try {
      const emailNorm = email.trim().toLowerCase();
      const c = UsuarioService.parseTipoParaChecks(tipo);
      // Igual ao web (CadastroUnificado): NAO existe POST /api/auth/cadastro.
      // O usuario + endereco so sao criados no validar-codigo; aqui so pede o codigo.
      await apiGetPublic('/api/auth/solicitar-codigo', { method: 'POST', body: JSON.stringify({ email: emailNorm, tipo: 'cadastro', nome: nome.trim(), nome_completo: nome.trim(), tipo_chave: UsuarioService.getTipoChave(c.trampar, c.contratar) }) });
      navigation.navigate('Codigo', { email: emailNorm, tipo: 'cadastro' });
    } catch (e: any) { setErro(e.message); } finally { setCarregando(false); }
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 110 }]}>
        <Text style={styles.title}>Cadastro</Text>
        <Text style={styles.subtitle}>Etapa {etapa + 1} de 3</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
          {[0, 1, 2].map((i) => (<View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= etapa ? '#FFC700' : theme.tracoInativo }} />))}
        </View>
        <ErrorBox msg={erro} />
        {etapa === 0 && TIPOS.map((t) => (
          <TouchableOpacity key={t.k} accessibilityRole="radio" accessibilityState={{ selected: tipo === t.k }} onPress={() => setTipo(t.k)} style={[styles.card, { borderWidth: tipo === t.k ? 3 : 1, borderColor: tipo === t.k ? '#FFC700' : theme.border }]}>
            <Text style={styles.subtitle}>{t.label}</Text>
          </TouchableOpacity>
        ))}
        {etapa === 1 && (<>
          <Text style={styles.label}>Nome *</Text>
          <TextInput style={styles.input} value={nome} onChangeText={setNome} placeholder="Seu nome" />
          <View style={{ height: 12 }} />
          <Text style={styles.label}>Email *</Text>
          <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="seu@email.com" />
        </>)}
        {etapa === 2 && (<View style={styles.card}><Text style={styles.label}>Revisao</Text><Text style={styles.subtitle}>{nome} — {email} — {tipo}</Text><Text style={styles.subtitle}>Endereco completo voce preenche no Perfil, igual ao web. O codigo chega por e-mail.</Text></View>)}
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 + insets.bottom, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.card, transform: [{ translateY: visivel ? 0 : 140 }], opacity: visivel ? 1 : 0 }} pointerEvents={visivel ? 'auto' : 'none'}>
        {etapa > 0 && (<TouchableOpacity onPress={() => setEtapa((e) => e - 1)} style={[styles.buttonSecondary, { flex: 1 }]}><Text style={styles.buttonSecondaryText}>Voltar</Text></TouchableOpacity>)}
        {etapa < 2
          ? <TouchableOpacity onPress={proximo} style={[styles.buttonPrimary, { flex: 1 }]}><Text style={styles.buttonPrimaryText}>Continuar</Text></TouchableOpacity>
          : <TouchableOpacity onPress={enviar} disabled={carregando} style={[styles.buttonPrimary, { flex: 1, opacity: carregando ? 0.6 : 1 }]}>{carregando ? <ActivityIndicator color='#fff' /> : <Text style={styles.buttonPrimaryText}>Criar conta</Text>}</TouchableOpacity>}
      </View>
    </View>
  );
}
