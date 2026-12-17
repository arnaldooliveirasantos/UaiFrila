import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { launchImageLibrary } from 'react-native-image-picker';
// Perfil NOVO MODELO: foto + dados + links secundarios.
// SEM botao de tema (toggleTheme nao existia no ThemeContext — o tema
// segue o dispositivo) e SEM biometria.
export function TelaPerfil() {
  const { styles } = useTheme(); const { usuario, logout } = useAuth();
  const [foto, setFoto] = useState<string | null>(null);
  const escolherFoto = () => { launchImageLibrary({ mediaType: 'photo', quality: 0.7, maxWidth: 1024, maxHeight: 1024 }, (r) => { if (r.assets?.[0]?.uri) setFoto(r.assets[0].uri); }); };
  return <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 32 }]}>
    <Text style={styles.title}>Perfil</Text>
    <Text style={styles.subtitle}>{usuario?.nome || usuario?.email}</Text>
    <View style={styles.card}><Text style={styles.label}>Foto (comprimida: quality 0.7, max 1024px)</Text>{foto ? <Text style={styles.subtitle}>Foto selecionada — enviar para a API de perfil do web.</Text> : <Text style={styles.subtitle}>Sem foto.</Text>}
      <TouchableOpacity onPress={escolherFoto} style={{ marginTop: 12 }}><Text style={styles.linkText}>Escolher foto</Text></TouchableOpacity></View>
    <TouchableOpacity onPress={async () => { await logout(); }} style={{ alignSelf: 'flex-start' }}><Text style={[styles.linkText, { color: '#E53935' }]}>Sair</Text></TouchableOpacity>
  </ScrollView>;
}
