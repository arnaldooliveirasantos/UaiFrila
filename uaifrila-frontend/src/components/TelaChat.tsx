import React, { useEffect, useRef, useState } from 'react';
import { useUaiFrilaStyles } from '../styles/uaifrila.styles';
import { apiFetch } from '../utils/Api';

// TELA DE CHAT (site) — usa a API de chat que JA existe:
// GET /api/conversas/minhas | GET /api/conversas/:id/mensagens
// POST /api/conversas/:id/mensagens { texto } | POST /api/conversas/:id/lida
// Sem fallback: sem conversa, mostra a lista vazia com orientacao.
// Abrir uma conversa especifica: outra tela grava
// localStorage 'uaifrila_chat_conversa' = id e navega para 'chat'.
export default function TelaChat({ usuario, setTelaAtiva }: { usuario: any; setTelaAtiva: (t: string) => void }) {
  const styles = useUaiFrilaStyles();
  const [conversas, setConversas] = useState<any[]>([]);
  const [ativa, setAtiva] = useState<any>(null);
  const [mensagens, setMensagens] = useState<any[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const fimRef = useRef<HTMLDivElement | null>(null);

  const carregarConversas = async () => {
    try { const d: any = await apiFetch('/api/conversas/minhas'); const lista = d?.data || d || []; setConversas(Array.isArray(lista) ? lista : []); return lista; }
    catch (e: any) { setErro(e?.message || 'Não foi possível carregar as conversas'); return []; }
  };
  const abrirConversa = async (c: any) => {
    setAtiva(c); setMensagens([]); setErro('');
    try {
      const d: any = await apiFetch('/api/conversas/' + c.id + '/mensagens');
      setMensagens(d?.data || d || []);
      await apiFetch('/api/conversas/' + c.id + '/lida', { method: 'POST' });
    } catch (e: any) { setErro(e?.message || 'Não foi possível abrir a conversa'); }
  };
  useEffect(() => {
    let vivo = true;
    (async () => {
      const lista = await carregarConversas();
      const alvo = localStorage.getItem('uaifrila_chat_conversa');
      if (alvo && vivo) { localStorage.removeItem('uaifrila_chat_conversa'); const c = lista.find((x: any) => String(x.id) === String(alvo)); if (c) abrirConversa(c); }
      if (vivo) setCarregando(false);
    })();
    return () => { vivo = false; };
  }, []);
  useEffect(() => {
    if (!ativa) return;
    const t = setInterval(() => { apiFetch('/api/conversas/' + ativa.id + '/mensagens').then((d: any) => setMensagens(d?.data || d || [])).catch(() => {}); }, 5000);
    return () => clearInterval(t);
  }, [ativa?.id]);
  useEffect(() => { fimRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [mensagens]);

  const enviar = async () => {
    const t = texto.trim();
    if (!t || !ativa || enviando) return;
    setEnviando(true);
    try {
      const d: any = await apiFetch('/api/conversas/' + ativa.id + '/mensagens', { method: 'POST', body: JSON.stringify({ texto: t }) });
      const nova = d?.data || d; if (nova?.id) setMensagens((m) => [...m, nova]);
      setTexto(''); carregarConversas();
    } catch (e: any) { setErro(e?.message || 'Não foi possível enviar'); }
    finally { setEnviando(false); }
  };
  const nomeConversa = (c: any) => c.outro_nome || c.outroNome || c.trampo_titulo || c.trampoTitulo || ('Trampo #' + (c.trampo_id ?? c.trampoId ?? '?'));
  const meuId = Number(usuario?.id);

  if (carregando) return (<section className={styles.pageContainer + ' py-8'}><p className="text-sm font-black">Carregando conversas...</p></section>);
  return (
    <section className={styles.pageContainer + ' py-6'}>
      <h1 className="text-2xl font-black uppercase">Chat</h1>
      {erro && <div className="border-2 border-black bg-red-100 px-4 py-3 text-sm font-bold mt-3">{erro}</div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <div className="border-2 border-black bg-white p-3">
          <p className="text-[11px] font-black uppercase mb-2">Conversas</p>
          {!conversas.length && <p className="text-sm">Nenhuma conversa ainda. Aceite um trampo ou seja aceito em um trampo para conversar aqui.</p>}
          {conversas.map((c: any) => (
            <button key={c.id} type="button" onClick={() => abrirConversa(c)} className={'w-full text-left border-2 px-3 py-2 mb-2 ' + (ativa?.id === c.id ? 'border-black bg-[#FFC700]' : 'border-zinc-300 bg-white')}>
              <span className="block font-black text-sm">{nomeConversa(c)}</span>
              <span className="block text-xs opacity-70">Conversa #{c.id}</span>
            </button>
          ))}
        </div>
        <div className="md:col-span-2 border-2 border-black bg-white p-3 flex flex-col min-h-[420px]">
          {!ativa && <p className="text-sm">Selecione uma conversa para ver as mensagens.</p>}
          {ativa && (<>
            <div className="flex items-center justify-between border-b-2 border-black pb-2">
              <p className="font-black text-sm">{nomeConversa(ativa)}</p>
              <button type="button" onClick={() => setAtiva(null)} className="text-xs font-black underline md:hidden">Voltar</button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-2 max-h-[380px]">
              {!mensagens.length && <p className="text-sm opacity-70">Nenhuma mensagem ainda. Mande a primeira.</p>}
              {mensagens.map((m: any) => {
                const minha = Number(m.remetente_id ?? m.remetenteId) === meuId;
                return (<div key={m.id} className={'max-w-[80%] px-3 py-2 text-sm border-2 ' + (minha ? 'ml-auto bg-[#FFC700] border-black' : 'mr-auto bg-zinc-100 border-zinc-300')}>
                  <span className="block">{m.texto}</span>
                  <span className="block text-[10px] opacity-60 mt-1">{m.criado_em || m.criadoEm || ''}</span>
                </div>);
              })}
              <div ref={fimRef} />
            </div>
            <div className="flex gap-2 border-t-2 border-black pt-2">
              <input value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') enviar(); }} placeholder="Escreva sua mensagem..." className={styles.input} />
              <button type="button" onClick={enviar} disabled={enviando || !texto.trim()} className={styles.buttonPrimary()}>Enviar</button>
            </div>
          </>)}
        </div>
      </div>
      <button type="button" onClick={() => setTelaAtiva('trampos')} className="mt-4 text-xs font-black underline">← Voltar para Meus Trampos</button>
    </section>
  );
}
