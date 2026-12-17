import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useMostrarAoArrastar } from '../hooks/useMostrarAoArrastar';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';
// APP — Feed de trampos perto (Mural no app).
// Lista as vagas da API (GET /api/vagas). Tocar num trampo abre o detalhe.
// NOVO MODELO: cards compactos tocaveis, sem botao gigante; publicar vira
// FAB "+" pequeno. Sem fallback: erro de API aparece, nao lista fixa.
export function FeedTrampos({ navigation }: any) {
  const { styles, theme } = useTheme();
  const { visivel, onScroll } = useMostrarAoArrastar();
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
    <View style={{ flex: 1 }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.scroll, { paddingBottom: 180 }]}>
        <Text style={styles.title}>Trampos perto de você</Text>
        {!vagas.length && <Text style={styles.subtitle}>Nenhuma vaga aberta agora. Volte em alguns minutos.</Text>}
        {vagas.map((v: any) => (
          <TouchableOpacity key={v.id} onPress={() => navigation.navigate('DetalheTrampo', { vaga: v })} style={styles.card} accessibilityRole='button' accessibilityLabel={`Ver detalhes de ${v.titulo || v.funcao || 'vaga'}`}>
            <Text style={styles.label}>{v.funcao_nome || v.funcao || 'Trampo'}</Text>
            <Text style={[styles.title, { fontSize: 16 }]} numberOfLines={1}>{v.titulo || v.funcao || ('Vaga #' + v.id)}</Text>
            {!!v.descricao && <Text style={styles.subtitle} numberOfLines={2}>{v.descricao}</Text>}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <Text style={{ fontWeight: '900', fontSize: 15, color: theme.text }}>R$ {Number(v.valor_servico ?? v.valorServico ?? 0).toFixed(2).replace('.', ',')}{v.distancia_km ? ' • ' + Number(v.distancia_km).toFixed(1) + ' km' : ''}</Text>
              <Text style={{ fontWeight: '900', fontSize: 16, color: '#FFC700' }}>›</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <TouchableOpacity onPress={() => navigation.navigate('PublicarVagaPassos')} style={{ position: 'absolute', right: 16, bottom: 16, width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFC700', alignItems: 'center', justifyContent: 'center', elevation: 6, opacity: visivel ? 1 : 0 }} accessibilityLabel='Publicar vaga' pointerEvents={visivel ? 'auto' : 'none'}>
        <Text style={{ fontSize: 28, fontWeight: '900', color: '#000' }}>+</Text>
      </TouchableOpacity>
    </View>
  );
}
