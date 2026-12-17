import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { apiGetPublic } from '../services/api';

// TELA INICIAL DO APP = IGUAL A DO SITE (print de referencia: hom.uaifrila.com.br).
// Layout do site, sem rolagem, tela cheia:
//   - navbar fixa: logo + UAI FRILA + sol
//   - barra de progresso amarela cheia na largura
//   - badge "1 DE 4" amarelo no canto superior direito
//   - PASSO 1 / titulo gigante / subtitulo / descricao
//   - botao amarelo do slide + 2 setas quadradas com borda
//   - pontinhos (ativo = pilula amarela)
//   - barra fixa embaixo: CADASTRAR (azul) + ENTRAR (preto com borda branca)
// O fundo segue o modo do dispositivo: escuro = azul-marinho do print,
// claro = versao clara do mesmo layout (mesma estrutura, mesmas posicoes).
// Sem fallback: sem slides da API, mostra erro/estado vazio, nunca slide fixo.
type Slide = {
  id: number; titulo: string; subtitulo?: string; descricao?: string;
  texto_botao?: string; textoBotao?: string;
  acao_botao?: string; acaoBotao?: string;
  duracao_segundos?: number; duracaoSegundos?: number;
};

type Props = {
  onAcao: (acao: string) => void;
  onCadastro: () => void;
  onEntrar: () => void;
};

export function CarrosselSlidesStories({ onAcao, onCadastro, onEntrar }: Props) {
  const { isDark } = useTheme();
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
      .catch(() => { /* a chave vira o destino legado */ });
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

  const total = slides.length;
  const s = slides[ativo];
  const acao = s ? (s.acao_botao ?? s.acaoBotao ?? 'cadastro-freela') : 'cadastro-freela';
  const destino = acoes[acao]?.destino || acao;
  const textoBotao = s ? (s.texto_botao ?? s.textoBotao ?? acoes[acao]?.rotulo ?? 'Começar') : 'Começar';
  const ir = (delta: number) => { if (total) setAtivo((a) => (a + delta + total) % total); };

  // Paleta da landing: igual ao site. Escuro = o print (azul-marinho).
  const P = isDark
    ? { bg: '#0A2458', navbar: '#050D24', grade: 'rgba(255,255,255,0.07)', texto: '#FFFFFF', subtitulo: '#FFFFFF', descricao: 'rgba(255,255,255,0.92)', amarelo: '#FFC700', faixa: '#9CA3AF', setaBorda: '#FFFFFF', setaTexto: '#FFFFFF', barraFundo: '#050D24' }
    : { bg: '#EAF2FF', navbar: '#FFFFFF', grade: 'rgba(10,36,88,0.08)', texto: '#0A2458', subtitulo: '#0A2458', descricao: '#33415C', amarelo: '#FFC700', faixa: '#C7D2E8', setaBorda: '#0A2458', setaTexto: '#0A2458', barraFundo: '#FFFFFF' };

  const linhasGrade = Array.from({ length: 12 });

  return (
    <View style={[local.tela, { backgroundColor: P.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={P.navbar} />
      {/* Grade de fundo igual a do site */}
      <View pointerEvents="none" style={local.grade}>
        <View style={local.gradeLinhas}>
          {linhasGrade.map((_, i) => (
            <View key={'v' + i} style={[local.linhaV, { borderLeftColor: P.grade }]} />
          ))}
        </View>
        <View style={local.gradeLinhasH}>
          {linhasGrade.map((_, i) => (
            <View key={'h' + i} style={[local.linhaH, { borderTopColor: P.grade }]} />
          ))}
        </View>
      </View>

      {/* NAVBAR — igual ao site: logo + UAI FRILA + sol */}
      <View style={[local.navbar, { backgroundColor: P.navbar }]}>
        <View style={local.logoLinha}>
          <View style={local.logoBox}>
            <Text style={local.logoF}>f</Text>
            <Text style={local.logoPonto}>•</Text>
          </View>
          <Text style={[local.logoTexto, { color: isDark ? '#FFFFFF' : '#0A2458' }]}>UAI FRILA</Text>
        </View>
        <Text style={local.sol}>☀️</Text>
      </View>

      {/* Barra de progresso do slide atual */}
      <View style={[local.faixa, { backgroundColor: P.faixa }]}>
        {total > 0 && <View style={[local.faixaPreenchida, { width: `${((ativo + 1) / total) * 100}%` }]} />}
      </View>

      {/* Conteúdo — ocupa o resto e empurra os botões para baixo */}
      <View style={local.conteudo}>
        <View style={local.badgeLinha}>
          <View style={local.badge}>
            <Text style={local.badgeTexto}>{total > 0 ? `${ativo + 1} DE ${total}` : '—'}</Text>
          </View>
        </View>

        {erro ? (
          <View>
            <Text style={[local.passo, { color: P.amarelo }]}>ERRO</Text>
            <Text style={[local.titulo, { color: P.texto }]}>Não carregou</Text>
            <Text style={[local.descricao, { color: P.descricao }]}>{erro}</Text>
          </View>
        ) : !s ? (
          <View>
            <Text style={[local.passo, { color: P.amarelo }]}>UAI FRILA</Text>
            <Text style={[local.titulo, { color: P.texto }]}>Carregando…</Text>
          </View>
        ) : (
          <View>
            <Text style={[local.passo, { color: P.amarelo }]}>PASSO {ativo + 1}</Text>
            <Text style={[local.titulo, { color: P.texto }]}>{s.titulo}</Text>
            {!!s.subtitulo && <Text style={[local.subtitulo, { color: P.subtitulo }]}>{s.subtitulo}</Text>}
            {!!s.descricao && <Text style={[local.descricao, { color: P.descricao }]}>{s.descricao}</Text>}
          </View>
        )}

        <View>
          {/* Botão amarelo do slide + setas — igual ao site */}
          <View style={local.acaoLinha}>
            <TouchableOpacity
              onPress={() => { if (s) onAcao(destino); }}
              style={local.botaoSlide}
              disabled={!s}
            >
              <Text style={local.botaoSlideTexto}>{textoBotao}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => ir(-1)} style={[local.seta, { borderColor: P.setaBorda }]}>
              <Text style={[local.setaTexto, { color: P.setaTexto }]}>‹</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => ir(1)} style={[local.seta, { borderColor: P.setaBorda }]}>
              <Text style={[local.setaTexto, { color: P.setaTexto }]}>›</Text>
            </TouchableOpacity>
          </View>
          {/* Pontinhos */}
          <View style={local.pontos}>
            {slides.map((x, i) => (
              <View key={x.id} style={i === ativo ? local.pontoAtivo : local.ponto} />
            ))}
          </View>
        </View>
      </View>

      {/* Barra fixa embaixo — CADASTRAR / ENTRAR, igual ao site */}
      <View style={[local.barraBaixo, { backgroundColor: P.barraFundo }]}>
        <TouchableOpacity onPress={onCadastro} style={local.botaoCadastrar}>
          <Text style={local.botaoCadastrarTexto}>CADASTRAR</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onEntrar} style={local.botaoEntrar}>
          <Text style={local.botaoEntrarTexto}>ENTRAR</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  tela: { flex: 1 },
  grade: { ...StyleSheet.absoluteFillObject },
  gradeLinhas: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', justifyContent: 'space-around' },
  linhaV: { flex: 1, borderLeftWidth: 1 },
  gradeLinhasH: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-around' },
  linhaH: { height: 1, borderTopWidth: 1 },
  navbar: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  logoLinha: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: { width: 44, height: 44, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  logoF: { color: '#FFC700', fontWeight: '900', fontSize: 30, lineHeight: 32 },
  logoPonto: { color: '#E53935', fontWeight: '900', fontSize: 20, lineHeight: 22 },
  logoTexto: { fontWeight: '900', fontSize: 24, letterSpacing: -0.5 },
  sol: { fontSize: 28 },
  faixa: { height: 8, width: '100%' },
  faixaPreenchida: { height: 8, backgroundColor: '#FFC700' },
  conteudo: { flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, justifyContent: 'space-between' },
  badgeLinha: { alignItems: 'flex-end' },
  badge: { backgroundColor: '#FFC700', borderWidth: 2, borderColor: '#000000', paddingHorizontal: 12, paddingVertical: 8 },
  badgeTexto: { color: '#000000', fontWeight: '900', fontSize: 14, letterSpacing: 1 },
  passo: { fontSize: 14, fontWeight: '900', letterSpacing: 2, marginBottom: 10 },
  titulo: { fontSize: 44, fontWeight: '900', textTransform: 'uppercase', lineHeight: 48, letterSpacing: -0.5 },
  subtitulo: { fontSize: 22, fontWeight: '800', marginTop: 12, lineHeight: 28 },
  descricao: { fontSize: 17, fontWeight: '500', marginTop: 12, lineHeight: 25 },
  acaoLinha: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  botaoSlide: { backgroundColor: '#FFC700', borderWidth: 2, borderColor: '#000000', paddingVertical: 16, paddingHorizontal: 20, shadowColor: '#000', shadowOffset: { width: 6, height: 6 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 },
  botaoSlideTexto: { color: '#000000', fontWeight: '900', fontSize: 15, textTransform: 'uppercase' },
  seta: { width: 56, height: 56, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  setaTexto: { fontSize: 26, fontWeight: '900', lineHeight: 28 },
  pontos: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  pontoAtivo: { width: 36, height: 12, borderRadius: 6, backgroundColor: '#FFC700' },
  ponto: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#9CA3AF' },
  barraBaixo: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  botaoCadastrar: { flex: 1, height: 64, backgroundColor: '#0066FF', alignItems: 'center', justifyContent: 'center' },
  botaoCadastrarTexto: { color: '#FFFFFF', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  botaoEntrar: { flex: 1, height: 64, backgroundColor: '#000000', borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  botaoEntrarTexto: { color: '#FFFFFF', fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
});
