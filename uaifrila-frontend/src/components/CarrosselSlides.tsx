import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apiGetPublic } from '../utils/Api';

// LANDING — MODELO 1: slide em TELA CHEIA.
// Um slide por vez ocupando a tela toda, imagem de fundo (ou gradiente
// quando o slide nao tem imagem), texto gigante por cima, botao de acao
// funcionando. Barra de progresso no topo mostra o tempo do slide.
// Slides da API (GET /api/slides?origem=site). Sem fallback.
type Slide = {
  id: number; titulo: string; subtitulo?: string; descricao?: string;
  imagem_url?: string; imagemUrl?: string; texto_botao?: string; textoBotao?: string;
  acao_botao?: string; acaoBotao?: string; ordem?: number;
  duracao_segundos?: number; duracaoSegundos?: number;
};
// ACOES: nao ha mais mapa fixo aqui. Os botoes (rotulo + destino)
// vem da tabela slide_acoes_botao via GET /api/slides/acoes?origem=site.
// O fallback abaixo so serve se a API de acoes falhar.
type AcaoBotao = { chave: string; rotulo: string; icone?: string; destino: string };
const ACOES_FALLBACK: Record<string, string> = {
  'cadastro-freela': 'cadastro:FREELA', 'cadastro-contratante': 'cadastro:CONTRATANTE',
  mural: 'mural', login: 'login',
};
const FUNDOS = [
  'linear-gradient(135deg, #001233 0%, #0066FF 60%, #00C851 130%)',
  'linear-gradient(135deg, #1a1a00 0%, #CC9900 55%, #FFC700 110%)',
  'linear-gradient(135deg, #0a0a0a 0%, #333 60%, #0066FF 130%)',
];
export default function CarrosselSlides({ setTelaAtiva }: { setTelaAtiva: (t: string) => void }) {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [acoes, setAcoes] = useState<Record<string, AcaoBotao>>({});
  const [ativo, setAtivo] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let vivo = true;
    apiGetPublic('/api/slides?origem=site')
      .then((d: any) => {
        const lista = Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : [];
        if (vivo) { setSlides(lista); setAtivo(0); }
      })
      .catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível carregar os slides'); })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, []);

  // Acoes do botao (tabela slide_acoes_botao), ja com o destino do SITE.
  useEffect(() => {
    let vivo = true;
    apiGetPublic('/api/slides/acoes?origem=site')
      .then((d: any) => {
        const lista = Array.isArray(d?.data) ? d.data : [];
        if (!vivo) return;
        const mapa: Record<string, AcaoBotao> = {};
        lista.forEach((a: any) => { if (a?.chave) mapa[a.chave] = a; });
        setAcoes(mapa);
      })
      .catch(() => { /* fallback ACOES_FALLBACK assume */ });
    return () => { vivo = false; };
  }, []);

  const duracao = useMemo(() => {
    const d = Number(slides[ativo]?.duracao_segundos ?? slides[ativo]?.duracaoSegundos ?? 5);
    return Number.isFinite(d) && d >= 3 && d <= 15 ? d : 5;
  }, [slides, ativo]);

  useEffect(() => {
    if (!slides.length) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAtivo((a) => (a + 1) % slides.length), duracao * 1000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [slides.length, ativo, duracao]);

  // Destino vem da TABELA (slide_acoes_botao.destino_site).
  // Formato "tela" ou "tela:parametro" — ex.: "cadastro:FREELA".
  const irParaAcao = (s: Slide) => {
    const acao = s.acao_botao ?? s.acaoBotao ?? 'cadastro-freela';
    const destino = acoes[acao]?.destino || ACOES_FALLBACK[acao] || 'login';
    const [tela, param] = destino.split(':');
    if (tela === 'cadastro') { if (param) localStorage.setItem('uaifrila_tipo_cadastro', param); setTelaAtiva('cadastro'); }
    else if (tela === 'mural') setTelaAtiva('mural');
    else setTelaAtiva('login');
  };

  if (carregando) return (<section className="flex-1 flex items-center justify-center bg-black text-white"><p className="text-sm font-black">Carregando slides...</p></section>);
  if (erro) return (<section className="flex-1 flex items-center justify-center px-4"><div className="border-2 border-black bg-red-100 px-4 py-3 text-sm font-bold text-black">Slides indisponíveis: {erro}</div></section>);
  if (!slides.length) return (<section className="flex-1 flex items-center justify-center px-4"><div className="border-2 border-black bg-[#FFC700] px-4 py-3 text-sm font-bold text-black">Nenhum slide cadastrado ainda. Crie um slide na pagina admin (admin-slides).</div></section>);

  const atual = slides[ativo];
  const img = atual.imagem_url ?? atual.imagemUrl ?? '';
  const textoBotao = atual.texto_botao ?? atual.textoBotao ?? acoes[atual.acao_botao ?? '']?.rotulo ?? 'Começar';

  return (
    <section className="flex-1 min-h-0 relative overflow-hidden flex flex-col pt-14">
      <style>{'@keyframes progressoSlide { from { width: 0%; } to { width: 100%; } }'}</style>
      {/* Fundo: imagem do slide ou gradiente da marca */}
      {img ? <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover" /> : <div className="absolute inset-0" style={{ background: FUNDOS[ativo % FUNDOS.length] }} />}
      <div className="absolute inset-0 bg-black/55" />
      {/* Barra de progresso do slide atual */}
      <div className="relative h-1.5 bg-white/25">
        <div key={ativo} className="h-full bg-[#FFC700]" style={{ animation: 'progressoSlide ' + duracao + 's linear forwards' }} />
      </div>
      <span className="relative self-end m-4 text-[11px] font-black uppercase bg-[#FFC700] text-black border-2 border-black px-2 py-1">{ativo + 1} de {slides.length}</span>
      {/* Texto gigante por cima */}
      <div className="relative flex-1 min-h-0 flex flex-col justify-center overflow-hidden px-4 sm:px-8 pt-4 pb-28 sm:pb-32 max-w-[1280px] w-full mx-auto">
        <p className="text-[11px] font-black uppercase tracking-widest text-[#FFC700]">Passo {ativo + 1}</p>
        <h2 className="text-white font-black uppercase leading-[0.95] tracking-tighter text-[clamp(1.9rem,8vw,4.5rem)] mt-2 max-w-[16ch]">{atual.titulo}</h2>
        {!!atual.subtitulo && <p className="text-white text-[clamp(1rem,3vw,1.25rem)] font-bold mt-2 sm:mt-3">{atual.subtitulo}</p>}
        {!!atual.descricao && <p className="text-white/90 text-[clamp(0.85rem,2.2vw,1rem)] font-medium mt-2 max-w-[55ch] leading-snug">{atual.descricao}</p>}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-4 sm:mt-6 shrink-0">
          <button type="button" onClick={() => irParaAcao(atual)} className="bg-[#FFC700] text-black border-2 border-black px-4 sm:px-6 py-2.5 sm:py-3 font-black uppercase text-xs sm:text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] cursor-pointer">{textoBotao}</button>
          <button type="button" onClick={() => setAtivo((ativo - 1 + slides.length) % slides.length)} aria-label="Slide anterior" className="w-10 h-10 sm:w-11 sm:h-11 border-2 border-white text-white font-black bg-black/40 shrink-0">‹</button>
          <button type="button" onClick={() => setAtivo((ativo + 1) % slides.length)} aria-label="Próximo slide" className="w-10 h-10 sm:w-11 sm:h-11 border-2 border-white text-white font-black bg-black/40 shrink-0">›</button>
        </div>
        <div className="flex gap-2 mt-4 sm:mt-6 shrink-0">
          {slides.map((s, i) => (
            <button key={s.id} type="button" aria-label={'Slide ' + (i + 1)} onClick={() => setAtivo(i)} className={'rounded-full transition-all ' + (i === ativo ? 'w-8 h-3 bg-[#FFC700]' : 'w-3 h-3 bg-white/60')} />
          ))}
        </div>
      </div>
    </section>
  );
}
