import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { apiGetPublic } from '../services/api';

// MODELO C — slides estilo STORIES na tela inicial do app (antes do login).
// Ocupa a tela, avanca sozinho a cada duracao_segundos do slide, com
// segmentos de progresso no topo. Toque na esquerda volta, na direita avanca.
// Sem fallback: se a API falhar, mostra o erro, nao slides fixos.
type Slide = {
  id: number; titulo: string; subtitulo?: string; descricao?: string;
  imagem_url?: string; imagemUrl?: string; texto_botao?: string; textoBotao?: string;
  acao_botao?: string; acaoBotao?: string; duracao_segundos?: number; duracaoSegundos?: number;
};

export function CarrosselSlidesStories({ onAcao }: { onAcao: (acao: string) => void }) {
  const { styles } = useTheme();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [ativo, setAtivo] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [acoes, setAcoes] = useState<Record<string, { destino: string; rotulo: string }>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let vivo = true;
    apiGetPublic('/api/slides/acoes?origem=app')
      .then((d: any) => {
        const lista = Array.isArray(d?.data) ? d.data : [];
        if (!vivo) return;
        const mapa: Record<string, { destino: string; rotulo: string }> = {};
        lista.forEach((a: any) => { if (a?.chave) mapa[a.chave] = a; });
        setAcoes(mapa);
      })
      .catch(() => { /* fallback: a chave vira o destino legado */ });
    apiGetPublic('/api/slides?origem=app')
      .then((d: any) => {
        const lista = Array.isArray(d?.data) ? d.data : [];
        if (vivo) { setSlides(lista); setAtivo(0); }
      })
      .catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível carregar os slides'); });
    return () => { vivo = false; };
  }, []);

  const duracao = (() => {
    const d = Number(slides[ativo]?.duracao_segundos ?? slides[ativo]?.duracaoSegundos ?? 5);
    return Number.isFinite(d) && d >= 3 && d <= 15 ? d : 5;
  })();

  useEffect(() => {
    if (!slides.length) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAtivo((a) => (a + 1) % slides.length), duracao * 1000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [slides.length, ativo, duracao]);

  if (erro) return (<View style={styles.errorBox}><Text style={styles.errorText}>{erro}</Text></View>);
  if (!slides.length) return null;
  const s = slides[ativo];
  const imagem = s.imagem_url ?? s.imagemUrl ?? '';
  const textoBotao = s.texto_botao ?? s.textoBotao ?? acoes[acao]?.rotulo ?? 'Começar';
  const acao = s.acao_botao ?? s.acaoBotao ?? 'cadastro-freela';
  // Destino vem da TABELA (slide_acoes_botao.destino_app). Se a API de
  // acoes falhar, passa a chave e a TelaInicial usa o mapa legado.
  const destino = acoes[acao]?.destino || acao;

  return (
    <View style={local.card}>
      <View style={local.progresso}>
        {slides.map((x, i) => (
          <View key={x.id} style={[local.traco, { backgroundColor: i === ativo ? '#000' : '#D4D4D8' }]} />
        ))}
      </View>
      {imagem ? (
        <Image source={{ uri: imagem }} style={local.imagem} resizeMode="cover" />
      ) : (
        <View style={local.imagemVazia}><Text style={local.imagemVaziaTexto}>UAI FRILA</Text></View>
      )}
      <Text style={styles.label}>Passo {ativo + 1} de {slides.length}</Text>
      <Text style={styles.title}>{s.titulo}</Text>
      {!!s.subtitulo && <Text style={styles.subtitle}>{s.subtitulo}</Text>}
      {!!s.descricao && <Text style={styles.subtitle}>{s.descricao}</Text>}
      <View style={local.navegacao}>
        <TouchableOpacity onPress={() => setAtivo((ativo - 1 + slides.length) % slides.length)} style={local.seta}><Text style={local.setaTexto}>‹ Voltar</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => setAtivo((ativo + 1) % slides.length)} style={local.seta}><Text style={local.setaTexto}>Avançar ›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => onAcao(destino)} style={styles.buttonPrimary}><Text style={styles.buttonPrimaryText}>{textoBotao}</Text></TouchableOpacity>
    </View>
  );
}

const local = StyleSheet.create({
  card: { marginBottom: 12 },
  progresso: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  traco: { flex: 1, height: 4 },
  imagem: { width: '100%', height: 180, borderWidth: 2, borderColor: '#000', marginBottom: 12 },
  imagemVazia: { width: '100%', height: 180, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  imagemVaziaTexto: { color: '#fff', fontWeight: '900', fontSize: 20, letterSpacing: 1 },
  navegacao: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 12 },
  seta: { paddingVertical: 6, paddingHorizontal: 4 },
  setaTexto: { fontWeight: '900', fontSize: 12, textTransform: 'uppercase' },
});
