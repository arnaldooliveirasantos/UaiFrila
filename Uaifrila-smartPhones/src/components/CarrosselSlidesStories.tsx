import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ImageBackground, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { apiGetPublic, listaDaApi } from '../services/api';
import { AppButton, ErrorBox } from './AppButton';
import { Icone } from './Icone';

// Tela inicial do app = landing do frontend web (CarrosselSlides.tsx):
// slides de GET /api/slides?origem=app e ações do botão de
// GET /api/slides/acoes?origem=app (tabela slide_acoes_botao, destino
// já resolvido para o app). Sem fallback/mock: erro da API aparece na
// tela, ação sem destino/texto deixa o botão desabilitado e destino
// desconhecido vira erro visível (quem resolve é a TelaInicial, que
// devolve a mensagem). Cores e respiro lateral vêm do tema
// (useTheme/styles), igual ao restante do app.
type Slide = {
  id: number; titulo: string; subtitulo?: string; descricao?: string;
  imagem_url?: string; imagemUrl?: string;
  texto_botao?: string; textoBotao?: string;
  acao_botao?: string; acaoBotao?: string;
  duracao_segundos?: number; duracaoSegundos?: number;
};
type AcaoBotao = { chave: string; rotulo: string; icone?: string; destino: string };

type Props = {
  // Devolve mensagem de erro se o destino não for reconhecido, ou null.
  onAcao: (destino: string) => string | null;
  onCadastro: () => void;
  onEntrar: () => void;
};

export function CarrosselSlidesStories({ onAcao, onCadastro, onEntrar }: Props) {
  const { styles, palette, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [acoes, setAcoes] = useState<Record<string, AcaoBotao>>({});
  const [ativo, setAtivo] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [erroAcoes, setErroAcoes] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let vivo = true;
    apiGetPublic('/api/slides?origem=app')
      .then((d: any) => {
        const lista = listaDaApi(d, 'Slides da tela inicial');
        if (vivo) { setSlides(lista); setAtivo(0); }
      })
      .catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível carregar os slides'); })
      .finally(() => { if (vivo) setCarregando(false); });
    apiGetPublic('/api/slides/acoes?origem=app')
      .then((d: any) => {
        const lista = listaDaApi(d, 'Ações dos slides');
        if (!vivo) return;
        const mapa: Record<string, AcaoBotao> = {};
        lista.forEach((a: any) => { if (a?.chave) mapa[a.chave] = a; });
        setAcoes(mapa);
      })
      .catch((e: any) => { if (vivo) setErroAcoes(e?.message || 'Não foi possível carregar as ações dos slides'); });
    return () => { vivo = false; };
  }, []);

  const atual = slides[ativo];
  // Igual ao web: duração fora de 3–15s não inventa tempo; sem avanço automático.
  const duracao = (() => {
    const d = Number(atual?.duracao_segundos ?? atual?.duracaoSegundos);
    return Number.isFinite(d) && d >= 3 && d <= 15 ? d : null;
  })();

  useEffect(() => {
    if (!slides.length || duracao === null) return;
    timer.current = setTimeout(() => setAtivo((a) => (a + 1) % slides.length), duracao * 1000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [slides.length, ativo, duracao]);

  const ir = (delta: number) => {
    if (slides.length) setAtivo((a) => (a + delta + slides.length) % slides.length);
  };

  const acaoAtual = atual?.acao_botao ?? atual?.acaoBotao;
  const destinoAtual = acaoAtual ? acoes[acaoAtual]?.destino : undefined;
  const textoBotao = atual?.texto_botao ?? atual?.textoBotao
    ?? (acaoAtual ? acoes[acaoAtual]?.rotulo : undefined);
  const botaoDisponivel = Boolean(destinoAtual && textoBotao);

  const tocarAcao = () => {
    if (!destinoAtual) {
      setErroAcoes(`Ação do slide não encontrada: ${acaoAtual || '(sem ação)'}`);
      return;
    }
    const problema = onAcao(destinoAtual);
    if (problema) setErroAcoes(problema);
  };

  const img = atual?.imagem_url ?? atual?.imagemUrl;

  const conteudo = (
    <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, justifyContent: 'space-between' }}>
      <View style={{ alignItems: 'flex-end' }}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{slides.length ? `${ativo + 1} DE ${slides.length}` : '—'}</Text>
        </View>
      </View>

      <View>
        {carregando ? (
          <View style={{ alignItems: 'flex-start', gap: 12 }}>
            <ActivityIndicator color={palette.accent} />
            <Text style={styles.body}>Carregando slides…</Text>
          </View>
        ) : erro ? (
          <View>
            <Text style={[styles.caption, { color: palette.danger }]}>ERRO</Text>
            <Text style={styles.title}>Slides indisponíveis</Text>
            <ErrorBox msg={erro} />
          </View>
        ) : !atual ? (
          <View>
            <Text style={styles.title}>Nenhum slide cadastrado</Text>
            <Text style={styles.subtitle}>Crie um slide no painel admin para a tela inicial aparecer aqui.</Text>
          </View>
        ) : (
          <View>
            <Text style={[styles.caption, { color: palette.accent }]}>PASSO {ativo + 1}</Text>
            <Text style={[styles.title, { fontSize: 40, lineHeight: 44 }]}>{atual.titulo}</Text>
            {!!atual.subtitulo && (
              <Text style={[styles.subtitle, { fontSize: 20, fontWeight: '800' }]}>{atual.subtitulo}</Text>
            )}
            {!!atual.descricao && <Text style={styles.body}>{atual.descricao}</Text>}
          </View>
        )}
        {!!erroAcoes && (
          <View style={{ marginTop: 12 }}>
            <ErrorBox msg={`Ações do slide indisponíveis: ${erroAcoes}`} />
          </View>
        )}
      </View>

      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={textoBotao || 'Ação indisponível'}
            disabled={!botaoDisponivel}
            onPress={tocarAcao}
            style={[styles.buttonWarning, { paddingVertical: 16, paddingHorizontal: 20 }, !botaoDisponivel ? { opacity: 0.55 } : null]}>
            <Text style={styles.buttonWarningText}>{textoBotao || 'Ação indisponível'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button" accessibilityLabel="Slide anterior"
            disabled={!slides.length} onPress={() => ir(-1)}
            style={[styles.chip, { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }]}>
            <Icone nome="chevron-left" tamanho={24} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button" accessibilityLabel="Próximo slide"
            disabled={!slides.length} onPress={() => ir(1)}
            style={[styles.chip, { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }]}>
            <Icone nome="chevron-right" tamanho={24} />
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          {slides.map((s, i) => (
            <TouchableOpacity
              key={s.id} accessibilityRole="button" accessibilityLabel={`Slide ${i + 1}`}
              onPress={() => setAtivo(i)}
              style={{
                width: i === ativo ? 36 : 12, height: 12, borderRadius: 6,
                backgroundColor: i === ativo ? palette.accent : palette.tracoInativo,
              }} />
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {/* Topo: marca + alternar tema (sol/lua), com respiro lateral */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingVertical: 12,
        borderBottomWidth: 2, borderBottomColor: palette.border, backgroundColor: palette.card,
      }}>
        <Text style={[styles.title, { marginBottom: 0 }]}>
          UAI <Text style={{ color: palette.accent }}>FRILA</Text>
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Usar tema claro' : 'Usar tema escuro'}
          onPress={toggleTheme}
          style={[styles.chip, { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }]}>
          <Icone nome={isDark ? 'sun' : 'moon'} tamanho={22} />
        </TouchableOpacity>
      </View>

      {/* Barra de progresso do slide atual */}
      <View style={{ height: 8, backgroundColor: palette.tracoInativo }}>
        {slides.length > 0 && (
          <View style={{ height: 8, width: `${((ativo + 1) / slides.length) * 100}%`, backgroundColor: palette.accent }} />
        )}
      </View>

      {img ? (
        <ImageBackground source={{ uri: img }} style={{ flex: 1 }} resizeMode="cover">
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: palette.bg, opacity: 0.88 }} />
          {conteudo}
        </ImageBackground>
      ) : (
        <View style={{ flex: 1 }}>{conteudo}</View>
      )}

      {/* Cadastrar / Entrar fixos embaixo, com respiro lateral */}
      <View style={[styles.barraInferior, { flexDirection: 'row', gap: 12, paddingBottom: 12 + insets.bottom }]}>
        <View style={{ flex: 1 }}>
          <AppButton title="Cadastrar" onPress={onCadastro} />
        </View>
        <View style={{ flex: 1 }}>
          <AppButton title="Entrar" variant="secondary" onPress={onEntrar} />
        </View>
      </View>
    </SafeAreaView>
  );
}
