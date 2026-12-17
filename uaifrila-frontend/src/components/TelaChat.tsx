import React, { useEffect, useRef, useState } from 'react';
import { useUaiFrilaStyles } from '../styles/uaifrila.styles';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../utils/Api';
import { VariavelService } from '../services/VariavelService';

// TELA DE CHAT (site) — mesma API do app smartPhones:
// GET /api/conversas/minhas | GET /api/conversas/:id/mensagens
// POST /api/conversas/:id/mensagens { texto } | POST /api/conversas/:id/lida
// A lista ja vem com outro_nome, trampo_titulo, ultima_mensagem_texto
// e nao_lidas da API. Sem fallback: erro aparece na tela.
// Abrir conversa especifica: outra tela grava
// localStorage 'uaifrila_chat_conversa' = id e navega para 'chat'.
export default function TelaChat({ usuario, setTelaAtiva }: { usuario: any; setTelaAtiva: (t: string) => void }) {
  const styles = useUaiFrilaStyles();
  const { isDark } = useTheme();
  const [conversas, setConversas] = useState<any[]>([]);
  const [ativa, setAtiva] = useState<any>(null);
  const [mensagens, setMensagens] = useState<any[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const fimRef = useRef<HTMLDivElement | null>(null);

  const carregarConversas = async () => {
    try {
      const d: any = await apiFetch('/api/conversas/minhas');
      if (!Array.isArray(d?.data)) throw new Error('Conversas: resposta da API fora do formato esperado');
      setConversas(d.data);
      return d.data;
    } catch (e: any) { setErro(e?.message || 'Não foi possível carregar as conversas'); return []; }
  };
  const abrirConversa = async (c: any) => {
    setAtiva(c); setMensagens([]); setErro('');
    try {
      const d: any = await apiFetch('/api/conversas/' + c.id + '/mensagens');
      if (!Array.isArray(d?.data)) throw new Error('Mensagens: resposta da API fora do formato esperado');
      setMensagens(d.data);
      await apiFetch('/api/conversas/' + c.id + '/lida', { method: 'POST' });
      setConversas((lista) => lista.map((x) => (x.id === c.id ? { ...x, nao_lidas: 0 } : x)));
    } catch (e: any) { setErro(e?.message || 'Não foi possível abrir a conversa'); }
  };
  useEffect(() => {
    let vivo = true;
    (async () => {
      const lista = await carregarConversas();
      const alvo = localStorage.getItem('uaifrila_chat_conversa');
      if (alvo && vivo) {
        localStorage.removeItem('uaifrila_chat_conversa');
        const c = lista.find((x: any) => String(x.id) === String(alvo));
        if (c) abrirConversa(c);
      }
      if (vivo) setCarregando(false);
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ativa) return;
    let t: ReturnType<typeof setInterval> | null = null;
    let vivo = true;
    // Intervalo vem de variaveis_sistema (CHAT_POLLING_MS), sem valor fixo.
    new VariavelService().buscarChatPollingMs()
      .then((ms) => {
        if (!vivo) return;
        if (!(ms > 0)) { setErro('CHAT_POLLING_MS deve ser maior que zero'); return; }
        t = setInterval(() => {
          apiFetch('/api/conversas/' + ativa.id + '/mensagens')
            .then((d: any) => {
              if (!Array.isArray(d?.data)) throw new Error('Mensagens: resposta da API fora do formato esperado');
              setMensagens(d.data); setErro('');
            })
            .catch((e: any) => setErro(e?.message || 'Não foi possível atualizar as mensagens'));
        }, ms);
      })
      .catch((e: any) => { if (vivo) setErro(e?.message || 'Não foi possível carregar o intervalo do chat'); });
    return () => { vivo = false; if (t) clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativa?.id]);
  useEffect(() => { fimRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [mensagens]);

  const enviar = async () => {
    const t = texto.trim();
    if (!t || !ativa || enviando) return;
    setEnviando(true);
    try {
      const d: any = await apiFetch('/api/conversas/' + ativa.id + '/mensagens', { method: 'POST', body: JSON.stringify({ texto: t }) });
      const nova = d?.data;
      if (!nova?.id) throw new Error('A API não devolveu a mensagem enviada');
      setMensagens((m) => [...m, nova]);
      setTexto('');
      carregarConversas();
    } catch (e: any) { setErro(e?.message || 'Não foi possível enviar'); }
    finally { setEnviando(false); }
  };
  const nomeConversa = (c: any) => c.outro_nome || c.trampo_titulo || ('Trampo #' + (c.trampoId ?? c.trampo_id ?? '?'));
  const hora = (v: any) => {
    const d = v ? new Date(v) : null;
    return d && !Number.isNaN(d.getTime())
      ? d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
      : '';
  };
  const meuId = Number(usuario?.id);
  const borda = isDark ? 'border-white' : 'border-black';
  const fundoSuave = isDark ? 'bg-zinc-800' : 'bg-zinc-100';

  if (carregando) return (<section className={styles.pageContainer + ' py-8'}><p className="text-sm font-black">Carregando conversas...</p></section>);
  return (
    <section className={styles.pageContainer + ' py-6'}>
      <h1 className="text-2xl font-black uppercase">Chat</h1>
      {erro && <div className={styles.errorBox + ' mt-3'}>{erro}</div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <div className={styles.cardSmall}>
          <p className="text-[11px] font-black uppercase mb-2">Conversas</p>
          {!conversas.length && <p className="text-sm">Nenhuma conversa ainda. Aceite um trampo ou seja aceito em um trampo para conversar aqui.</p>}
          {conversas.map((c: any) => (
            <button key={c.id} type="button" onClick={() => abrirConversa(c)}
              className={'w-full text-left border-2 px-3 py-2 mb-2 ' + (ativa?.id === c.id ? 'border-black bg-[#FFC700] text-black' : borda)}>
              <span className="flex items-center justify-between gap-2">
                <span className="font-black text-sm">{nomeConversa(c)}</span>
                {Number(c.nao_lidas) > 0 && (
                  <span className="bg-[#E53935] text-white border-2 border-black px-2 py-0.5 text-[11px] font-black">{c.nao_lidas}</span>
                )}
              </span>
              {!!c.trampo_titulo && !!c.outro_nome && <span className="block text-xs opacity-70">{c.trampo_titulo}</span>}
              {!!c.ultima_mensagem_texto && <span className="block text-xs opacity-70 truncate">{c.ultima_mensagem_texto}</span>}
            </button>
          ))}
        </div>
        <div className={styles.cardSmall + ' md:col-span-2 flex flex-col min-h-[420px]'}>
          {!ativa && <p className="text-sm">Selecione uma conversa para ver as mensagens.</p>}
          {ativa && (<>
            <div className={'flex items-center justify-between border-b-2 pb-2 ' + borda}>
              <div>
                <p className="font-black text-sm">{nomeConversa(ativa)}</p>
                {!!ativa.trampo_titulo && !!ativa.outro_nome && <p className="text-xs opacity-70">{ativa.trampo_titulo}</p>}
              </div>
              <button type="button" onClick={() => setAtiva(null)} className="text-xs font-black underline md:hidden">Voltar</button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-2 max-h-[380px]">
              {!mensagens.length && <p className="text-sm opacity-70">Nenhuma mensagem ainda. Mande a primeira.</p>}
              {mensagens.map((m: any) => {
                const minha = Number(m.remetenteId ?? m.remetente_id) === meuId;
                return (
                  <div key={m.id} className={'max-w-[80%] px-3 py-2 text-sm border-2 ' + (minha ? 'ml-auto bg-[#FFC700] border-black text-black' : 'mr-auto ' + fundoSuave + ' ' + borda)}>
                    <span className="block whitespace-pre-wrap break-words">{m.texto}</span>
                    <span className="block text-[10px] opacity-60 mt-1">
                      {hora(m.createdAt ?? m.criado_em)}{minha && m.lidaEm ? ' • lida' : ''}
                    </span>
                  </div>
                );
              })}
              <div ref={fimRef} />
            </div>
            <div className={'flex gap-2 border-t-2 pt-2 ' + borda}>
              <input value={texto} onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') enviar(); }}
                placeholder="Escreva sua mensagem..." className={styles.input} />
              <button type="button" onClick={enviar} disabled={enviando || !texto.trim()} className={styles.buttonPrimary()}>
                {enviando ? 'Enviando...' : 'Enviar'}
              </button>
            </div>
          </>)}
        </div>
      </div>
      <button type="button" onClick={() => setTelaAtiva('trampos')} className="mt-4 text-xs font-black underline">← Voltar para Meus Trampos</button>
    </section>
  );
}
