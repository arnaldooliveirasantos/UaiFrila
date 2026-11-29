import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppButton, ErrorBox } from '../../components/AppButton';
import { apiGetPublic } from '../../services/api';
import { UsuarioService } from '../../services/UsuarioService';
const TIPOS = [
  { k: 'FREELA', label: 'Freela - Quero trampar' },
  { k: 'CONTRATANTE', label: 'Contratante - Quero contratar' },
  { k: 'DUAL', label: 'Dual - Trampar e contratar' },
];
export function TelaCadastro({ navigation }: any) {
  const { styles } = useTheme();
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
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Cadastro</Text>
      <Text style={styles.subtitle}>Etapa {etapa + 1} de 3</Text>
      <ErrorBox msg={erro} />
      {etapa === 0 && TIPOS.map((t) => (
        <TouchableOpacity key={t.k} accessibilityRole="radio" accessibilityState={{ selected: tipo === t.k }} onPress={() => setTipo(t.k)} style={[styles.card, { borderWidth: tipo === t.k ? 4 : 2 }]}>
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
      {etapa === 2 && (<View style={styles.card}><Text style={styles.label}>Revisao</Text><Text style={styles.subtitle}>{nome} - {email} - {tipo}</Text><Text style={styles.subtitle}>Endereco completo voce preenche no Perfil, igual ao web. O codigo chega por e-mail.</Text></View>)}
      <View style={{ height: 16 }} />
      {etapa < 2 ? <AppButton title="Continuar" onPress={proximo} /> : <AppButton title="Criar conta" onPress={enviar} loading={carregando} />}
      {etapa > 0 && (<><View style={{ height: 12 }} /><AppButton title="Voltar" variant="secondary" onPress={() => setEtapa((e) => e - 1)} /></>)}
    </ScrollView>
  );
}
