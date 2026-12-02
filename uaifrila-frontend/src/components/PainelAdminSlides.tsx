import React, { useEffect, useState } from 'react';
import { apiFetch, apiGetPublic } from '../utils/Api';
import { useUaiFrilaStyles } from '../styles/uaifrila.styles';

// Pagina ADMIN de slides: criar, editar, desativar, excluir e ordenar.
// Mesmos campos da API: titulo, subtitulo, descricao, imagem_url, texto_botao,
// acao_botao, ordem, duracao_segundos, ativo, visivel_em, data_inicio, data_fim.
// ESTILO: so usa useUaiFrilaStyles (styles.*) — NENHUMA cor fixa
// (bg-white, border-black, bg-red-100...). Por isso a tela segue o tema
// claro/escuro igual as outras telas do admin. Antes ela usava classes
// fixas e no tema escuro o texto sumia (card branco com texto branco).
// Sem mock: tudo vem de /api/admin/slides.
type Slide = {
  id?: number; titulo: string; subtitulo: string; descricao: string;
  imagem_url: string; texto_botao: string; acao_botao: string;
  ordem: number; duracao_segundos: number; ativo: boolean;
  visivel_em: string; data_inicio: string; data_fim: string;
};
const VAZIO: Slide = {
  titulo: '', subtitulo: '', descricao: '', imagem_url: '', texto_botao: 'Começar',
  acao_botao: 'cadastro-freela', ordem: 1, duracao_segundos: 5, ativo: true,
  visivel_em: 'site,app', data_inicio: '', data_fim: '',
};
// ACOES: nao ha mais lista fixa. Vem da tabela slide_acoes_botao
// via GET /api/admin/slides/acoes (com destino_site e destino_app).
type AcaoBotao = {
  id: number; chave: string; rotulo: string; descricao?: string; icone?: string;
  destino_site: string; destino_app: string; ativo: boolean; ordem: number;
};

// A API admin devolve destinoSite/destinoApp (o toJSON do BaseModel
// usa o nome da PROPRIEDADE, nao o nome da coluna). O endpoint publico
// devolve destino_site/destino_app. Normaliza os dois formatos para
// um so, senao os destinos chegam undefined e o select fica vazio.
const normalizarAcoes = (lista: any): AcaoBotao[] =>
  (Array.isArray(lista) ? lista : []).map((a: any) => ({
    id: Number(a?.id ?? 0), chave: String(a?.chave ?? ''),
    rotulo: String(a?.rotulo ?? a?.chave ?? ''),
    descricao: String(a?.descricao ?? ''), icone: String(a?.icone ?? ''),
    destino_site: String(a?.destino_site ?? a?.destinoSite ?? ''),
    destino_app: String(a?.destino_app ?? a?.destinoApp ?? ''),
    ativo: a?.ativo === true || a?.ativo === 1, ordem: Number(a?.ordem ?? 1),
  }));

export default function PainelAdminSlides() {
  const styles = useUaiFrilaStyles();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [form, setForm] = useState<Slide>(VAZIO);
  const [editando, setEditando] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [acoes, setAcoes] = useState<AcaoBotao[]>([]);
  const [salvandoAcao, setSalvandoAcao] = useState<number | null>(null);

  const carregar = async () => {
    setCarregando(true);
    try {
      const d = await apiFetch('/api/admin/slides');
      const lista = Array.isArray(d?.data) ? d.data : [];
      setSlides(lista.map((s: any) => ({
        id: s.id, titulo: s.titulo ?? '', subtitulo: s.subtitulo ?? '',
        descricao: s.descricao ?? '', imagem_url: s.imagem_url ?? s.imagemUrl ?? '',
        texto_botao: s.texto_botao ?? s.textoBotao ?? 'Começar',
        acao_botao: s.acao_botao ?? s.acaoBotao ?? 'cadastro-freela',
        ordem: Number(s.ordem ?? 1), duracao_segundos: Number(s.duracao_segundos ?? s.duracaoSegundos ?? 5),
        ativo: s.ativo === true || s.ativo === 1, visivel_em: s.visivel_em ?? s.visivelEm ?? 'site,app',
        data_inicio: String(s.data_inicio ?? s.dataInicio ?? '').slice(0, 10),
        data_fim: String(s.data_fim ?? s.dataFim ?? '').slice(0, 10),
      })));
      // ACOES DO BOTAO: tenta o endpoint ADMIN primeiro (lista tudo,
      // inclusive inativas). Se ele falhar — ex.: a rota do PATCH_App
      // ainda nao foi aplicada na API — cai para o endpoint PUBLICO,
      // que devolve as acoes ativas com os dois destinos. Assim o
      // select NUNCA fica vazio por causa de uma rota faltando.
      // ANTES a busca ficava FORA do try: se desse erro, a promise
      // rejeitada nao era tratada e o setAcoes nunca rodava.
      try {
        const da: any = await apiFetch('/api/admin/slides/acoes');
        setAcoes(normalizarAcoes(da?.data));
      } catch {
        const dp: any = await apiGetPublic('/api/slides/acoes?origem=site');
        setAcoes(normalizarAcoes(dp?.data));
      }
    } catch (e: any) { setErro(e?.message || 'Não foi possível carregar os slides'); }
    finally { setCarregando(false); }
  };
  useEffect(() => { carregar(); }, []);

  const set = (k: keyof Slide, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const alternarVisivel = (valor: 'site' | 'app') => {
    const atual = form.visivel_em.split(',').filter(Boolean);
    const novo = atual.includes(valor) ? atual.filter((x) => x !== valor) : [...atual, valor];
    set('visivel_em', novo.join(','));
  };
  // UPLOAD DA IMAGEM: le o arquivo e grava como data URL (base64) no
  // campo imagem_url — a API nao tem endpoint de upload de arquivo e o
  // campo imagem_url ja e TEXT, entao nada muda no backend. Limite 2 MB
  // (vira ~2,7 MB em base64, abaixo do limite 10mb do express.json).
  const [carregandoImagem, setCarregandoImagem] = useState(false);
  const aoEscolherImagem = (arquivo?: File | null) => {
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) { setErro('Escolha um arquivo de imagem (PNG, JPG ou WebP)'); return; }
    if (arquivo.size > 2 * 1024 * 1024) { setErro('Imagem muito grande: use até 2 MB'); return; }
    setErro(''); setCarregandoImagem(true);
    const leitor = new FileReader();
    leitor.onload = () => { set('imagem_url', String(leitor.result || '')); setCarregandoImagem(false); };
    leitor.onerror = () => { setErro('Não foi possível ler a imagem'); setCarregandoImagem(false); };
    leitor.readAsDataURL(arquivo);
  };
  const salvarAcao = async (a: AcaoBotao) => {
    setErro(''); setSalvandoAcao(a.id);
    try {
      const r: any = await apiFetch(`/api/admin/slides/acoes/${a.id}`, { method: 'PUT', body: JSON.stringify({ rotulo: a.rotulo, destino_site: a.destino_site, destino_app: a.destino_app }) });
      if (r?.success === false) throw new Error(r?.message || 'Não foi possível salvar a ação');
      setMsg('Destino da ação "' + a.rotulo + '" salvo');
    } catch (e: any) { setErro(e?.message || 'Não foi possível salvar a ação'); }
    setSalvandoAcao(null);
  };
  const salvar = async () => {
    setMsg(''); setErro('');
    if (!form.titulo.trim()) { setErro('Preencha o título do slide'); return; }
    if (!form.ordem || form.ordem < 1) { setErro('Ordem deve ser 1 ou maior'); return; }
    if (form.duracao_segundos < 3 || form.duracao_segundos > 15) { setErro('Duração deve ser entre 3 e 15 segundos'); return; }
    setSalvando(true);
    try {
      const payload = { ...form, data_inicio: form.data_inicio || null, data_fim: form.data_fim || null };
      if (editando) await apiFetch(`/api/admin/slides/${editando}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await apiFetch('/api/admin/slides', { method: 'POST', body: JSON.stringify(payload) });
      setMsg(editando ? 'Slide atualizado.' : 'Slide criado.');
      setForm(VAZIO); setEditando(null); await carregar();
    } catch (e: any) { setErro(e?.message || 'Erro ao salvar slide'); }
    finally { setSalvando(false); }
  };
  const editar = (s: Slide) => { setForm(s); setEditando(s.id ?? null); setMsg(''); setErro(''); window.scrollTo(0, 0); };
  const excluir = async (id?: number) => {
    if (!id || !window.confirm('Excluir este slide?')) return;
    try { await apiFetch(`/api/admin/slides/${id}`, { method: 'DELETE' }); await carregar(); }
    catch (e: any) { setErro(e?.message || 'Erro ao excluir slide'); }
  };
  const alternarAtivo = async (s: Slide) => {
    try { await apiFetch(`/api/admin/slides/${s.id}`, { method: 'PUT', body: JSON.stringify({ ativo: !s.ativo }) }); await carregar(); }
    catch (e: any) { setErro(e?.message || 'Erro ao alterar slide'); }
  };
  const rotuloAcao = (v: string) => acoes.find((a) => a.chave === v)?.rotulo || v;

  return (
    <div className={styles.pageContainer}>
      <h1 className={styles.typography.h1}>Slides da landing</h1>
      <p className={styles.typography.body + ' mt-2'}>Exibidos antes do login e do cadastro, no site e no app. Menor ordem aparece primeiro.</p>
      {msg && <div className={styles.successBox + ' mt-4'}>{msg}</div>}
      {erro && <div className={styles.errorBox + ' mt-4'}>{erro}</div>}

      <div className={styles.card + ' mt-6'}>
        <h2 className={styles.typography.h2}>{editando ? 'Editar slide' : 'Novo slide'}</h2>
        <div className={styles.grid2Cols + ' mt-4'}>
          <div>
            <label className={styles.label}>Título *</label>
            <input value={form.titulo} onChange={(e) => set('titulo', e.target.value)} className={styles.input} placeholder="Quero trampar" />
          </div>
          <div>
            <label className={styles.label}>Subtítulo</label>
            <input value={form.subtitulo} onChange={(e) => set('subtitulo', e.target.value)} className={styles.input} placeholder="Trampos perto de você" />
          </div>
          <div className="md:col-span-2">
            <label className={styles.label}>Descrição (máx. 300)</label>
            <textarea value={form.descricao} maxLength={300} onChange={(e) => set('descricao', e.target.value)} className={styles.textarea} rows={2} />
            <p className={styles.typography.caption}>{form.descricao.length}/300</p>
          </div>
          <div className="md:col-span-2">
            <label className={styles.label}>Imagem do slide — carregar arquivo</label>
            {!!form.imagem_url && (
              <div className="mt-2">
                <img src={form.imagem_url} alt="Prévia da imagem do slide" className="w-full max-h-56 object-cover" />
                <div className="flex gap-2 mt-2 flex-wrap">
                  <label htmlFor="slide-imagem-arquivo" className={styles.buttonSecondary + ' cursor-pointer'}>Trocar imagem</label>
                  <button type="button" onClick={() => set('imagem_url', '')} className={styles.buttonGhost}>Remover imagem</button>
                </div>
              </div>
            )}
            {!form.imagem_url && (
              <label htmlFor="slide-imagem-arquivo" className={styles.input + ' cursor-pointer flex items-center justify-center !h-auto py-4'}>Clique para escolher a imagem (PNG, JPG ou WebP, até 2 MB)</label>
            )}
            <input id="slide-imagem-arquivo" type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => aoEscolherImagem(e.target.files?.[0])} />
            <p className={styles.typography.caption + ' mt-1'}>Sem URL: a imagem vai embutida no slide e aparece na landing, no admin e no app. Sem imagem, o slide usa o gradiente da marca.</p>
          </div>
          <div>
            <label className={styles.label}>Texto do botão</label>
            <input value={form.texto_botao} onChange={(e) => set('texto_botao', e.target.value)} className={styles.input} />
          </div>
          <div>
            <label className={styles.label}>Ação do botão</label>
            <select value={form.acao_botao} onChange={(e) => set('acao_botao', e.target.value)} className={styles.select}>{acoes.length ? acoes.map((a) => <option key={a.chave} value={a.chave}>{a.rotulo} — site: {a.destino_site} • app: {a.destino_app}</option>) : <option value={form.acao_botao}>Carregando ações do botão...</option>}</select>
          </div>
          <div>
            <label className={styles.label}>Ordem / importância *</label>
            <input type="number" min={1} value={form.ordem} onChange={(e) => set('ordem', Number(e.target.value))} className={styles.input} />
          </div>
          <div>
            <label className={styles.label}>Duração na tela (seg, 3–15)</label>
            <input type="number" min={3} max={15} value={form.duracao_segundos} onChange={(e) => set('duracao_segundos', Number(e.target.value))} className={styles.input} />
          </div>
          <div>
            <label className={styles.label}>Visível em</label>
            <div className="flex gap-2 mt-2 flex-wrap">
              <button type="button" onClick={() => alternarVisivel('site')} className={form.visivel_em.includes('site') ? styles.badge('warning') : styles.badge('default')}>Site {form.visivel_em.includes('site') ? '✓' : ''}</button>
              <button type="button" onClick={() => alternarVisivel('app')} className={form.visivel_em.includes('app') ? styles.badge('warning') : styles.badge('default')}>Smartphone {form.visivel_em.includes('app') ? '✓' : ''}</button>
            </div>
          </div>
          <div>
            <label className={styles.label}>Ativo</label>
            <div className="flex gap-2 mt-2 flex-wrap">
              <button type="button" onClick={() => set('ativo', true)} className={form.ativo ? styles.badge('success') : styles.badge('default')}>Sim</button>
              <button type="button" onClick={() => set('ativo', false)} className={!form.ativo ? styles.badge('danger') : styles.badge('default')}>Não</button>
            </div>
          </div>
          <div>
            <label className={styles.label}>Data de início (opcional)</label>
            <input type="date" value={form.data_inicio} onChange={(e) => set('data_inicio', e.target.value)} className={styles.input} />
          </div>
          <div>
            <label className={styles.label}>Data de fim (opcional)</label>
            <input type="date" value={form.data_fim} onChange={(e) => set('data_fim', e.target.value)} className={styles.input} />
          </div>
        </div>
        <div className="flex gap-3 mt-4 flex-wrap">
          <button onClick={salvar} disabled={salvando || carregandoImagem} className={styles.buttonPrimary(salvando || carregandoImagem)}>{carregandoImagem ? 'Carregando imagem...' : salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar slide'}</button>
          {editando && <button onClick={() => { setForm(VAZIO); setEditando(null); }} className={styles.buttonSecondary}>Cancelar edição</button>}
        </div>
      </div>

      {!!form.titulo && (
        <div className="mt-6">
          <h3 className={styles.typography.h3}>Prévia — como o slide vai aparecer na landing</h3>
          <div className={styles.cardHighlight + ' mt-3'}>
            {!!form.imagem_url && <img src={form.imagem_url} alt="" className="w-full max-h-40 object-cover mb-3" />}
            <p className={styles.typography.caption}>Passo — ordem {form.ordem} • {form.duracao_segundos}s</p>
            <p className={styles.typography.h2 + ' mt-2'}>{form.titulo}</p>
            {!!form.subtitulo && <p className={styles.typography.body + ' mt-1'}>{form.subtitulo}</p>}
            {!!form.descricao && <p className={styles.typography.bodySmall + ' mt-1'}>{form.descricao}</p>}
            <span className={styles.badge('default') + ' mt-3 inline-block'}>{form.texto_botao} → {rotuloAcao(form.acao_botao)}</span>
          </div>
        </div>
      )}

      {/* ACOES DO BOTAO — tabela slide_acoes_botao. Aqui se muda para
          onde cada botao leva no SITE e no APP, sem mexer em codigo.
          Formato: "tela" ou "tela:parametro" (ex.: cadastro:FREELA).
          ANTES o <h2> abria aqui e so fechava depois de "Slides —
          ordem de importancia", deixando o <h3>, o <p> e os cards
          DENTRO do h2 -> Warning validateDOMNesting. Agora cada
          titulo fecha na hora. */}
      <h2 className={styles.typography.h2 + ' mt-8'}>Ações do botão — para onde cada botão leva</h2>
      <p className={styles.typography.caption}>Site e app podem levar para lugares diferentes. Ex.: "mural" no site abre o Mural; no app leva para o Login (o Mural exige login no app).</p>
      {acoes.map((a) => (
        <div key={a.id} className={styles.card}>
          <p className={styles.typography.h3}>{a.icone} {a.rotulo} <span className={styles.typography.caption}>({a.chave})</span></p>
          <div className="grid gap-2 md:grid-cols-2">
            <div>
              <label className={styles.label}>Destino no SITE</label>
              <input value={a.destino_site} onChange={(e) => setAcoes((lista) => lista.map((x) => x.id === a.id ? { ...x, destino_site: e.target.value } : x))} className={styles.input} placeholder="cadastro:FREELA | mural | login" />
            </div>
            <div>
              <label className={styles.label}>Destino no APP</label>
              <input value={a.destino_app} onChange={(e) => setAcoes((lista) => lista.map((x) => x.id === a.id ? { ...x, destino_app: e.target.value } : x))} className={styles.input} placeholder="Cadastro:FREELA | Login" />
            </div>
          </div>
          <button onClick={() => salvarAcao(a)} disabled={salvandoAcao === a.id} className={styles.buttonSecondary}>{salvandoAcao === a.id ? 'Salvando...' : 'Salvar destino'}</button>
        </div>
      ))}

      <h2 className={styles.typography.h2 + ' mt-8'}>Slides — ordem de importância</h2>
      {carregando && <div className={styles.card + ' mt-4'}><p className={styles.typography.body + ' animate-pulse'}>Carregando slides...</p></div>}
      {!carregando && !slides.length && <div className={styles.cardSmall + ' mt-4'}><p className={styles.typography.body}>Nenhum slide criado ainda.</p></div>}
      {!carregando && slides.map((s) => (
        <div key={s.id} className={styles.cardSmall + ' mt-4'}>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className={styles.typography.h3}>{s.titulo}</p>
              {!!s.subtitulo && <p className={styles.typography.bodySmall}>{s.subtitulo}</p>}
            </div>
            <div className="flex gap-2 flex-wrap">
              <span className={styles.badge('warning')}>Ordem {s.ordem}{s.ordem === 1 ? ' • DESTAQUE' : ''}</span>
              <span className={s.ativo ? styles.badge('success') : styles.badge('danger')}>{s.ativo ? 'Ativo' : 'Inativo'}</span>
              <span className={styles.badge('default')}>{s.visivel_em}</span>
              <span className={styles.badge('default')}>{s.duracao_segundos}s</span>
            </div>
          </div>
          {!!s.descricao && <p className={styles.typography.bodySmall + ' mt-2'}>{s.descricao}</p>}
          <p className={styles.typography.caption + ' mt-2'}>Botão: {s.texto_botao} → {rotuloAcao(s.acao_botao)}</p>
          <div className="flex gap-2 mt-3 flex-wrap">
            <button onClick={() => editar(s)} className={styles.buttonSecondary}>Editar</button>
            <button onClick={() => alternarAtivo(s)} className={styles.buttonGhost}>{s.ativo ? 'Desativar' : 'Ativar'}</button>
            <button onClick={() => excluir(s.id)} className={styles.buttonDanger}>Excluir</button>
          </div>
        </div>
      ))}
    </div>
  );
}
