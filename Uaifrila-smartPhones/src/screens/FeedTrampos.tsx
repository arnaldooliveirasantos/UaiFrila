import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';

// APP — Feed de trampos perto (Mural no app).
// Lista as vagas da API (GET /api/vagas). Tocar num trampo abre o detalhe.
// Sem fallback: erro de API aparece, nao lista fixa.
export function FeedTrampos({ navigation }: any) {
  const { styles } = useTheme();
  const [vagas, setVagas] = useState<any[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  useEffect(() => {
    let vivo = true;
    apiFetch('/api/vagas').then((d: any) => { if (vivo) setVagas(d?.data || d || []); })
      .catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível carregar os trampos'); })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, []);
  if (carregando) return (<View style={styles.scroll}><ActivityIndicator /></View>);
  if (erro) return (<View style={styles.scroll}><Text style={styles.errorText}>{erro}</Text></View>);
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Trampos perto de você</Text>
      {!vagas.length && <Text style={styles.subtitle}>Nenhuma vaga aberta agora. Volte em alguns minutos.</Text>}
      {vagas.map((v: any) => (
        <TouchableOpacity key={v.id} onPress={() => navigation.navigate('DetalheTrampo', { vaga: v })} style={styles.card}>
          <Text style={styles.title}>{v.titulo || v.funcao || ('Vaga #' + v.id)}</Text>
          {!!v.descricao && <Text style={styles.subtitle} numberOfLines={2}>{v.descricao}</Text>}
          <Text style={styles.subtitle}>Valor: R$ {Number(v.valor_servico ?? v.valorServico ?? 0).toFixed(2).replace('.', ',')}{v.distancia_km ? ' • ' + Number(v.distancia_km).toFixed(1) + ' km' : ''}</Text>
          <Text style={styles.linkText}>Ver detalhes ›</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity onPress={() => navigation.navigate('PublicarVagaPassos')} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>Publicar vaga</Text></TouchableOpacity>
    </ScrollView>
  );
}
