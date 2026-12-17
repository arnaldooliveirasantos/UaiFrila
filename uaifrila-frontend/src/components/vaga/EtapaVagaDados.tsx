import React from 'react';
import { useUaiFrilaStyles } from '../../styles/uaifrila.styles';
import type { VagaForm } from './Types';

// Etapa 1/4 - O que e a vaga. So edita o form em memoria, nao salva.
// ORDEM NOVA: 1) Categoria -> 2) Funcao (filtrada pela categoria) ->
// 3) Template (filtrado pela funcao) -> titulo / descricao.
// Sem categoria, a funcao fica bloqueada. Sem funcao, o template pede
// para escolher a funcao primeiro. O template continua preenchendo
// titulo e descricao (e a funcao, se ainda nao estiver).
export default function EtapaVagaDados({ form, setForm, categorias, categoriaId, onTrocarCategoria, funcoes, carregandoFuncoes, templates, aplicarTemplate }: {
  form: VagaForm; setForm: (f: any) => void;
  categorias: any[]; categoriaId: number | null; onTrocarCategoria: (id: number | null) => void;
  funcoes: any[]; carregandoFuncoes: boolean;
  templates: any[]; aplicarTemplate: (id: string) => void;
}) {
  const styles = useUaiFrilaStyles();
  return (<>
    <div>
      <label className={styles.label}>Categoria *</label>
      <select value={categoriaId ?? ''} onChange={(e) => onTrocarCategoria(e.target.value ? Number(e.target.value) : null)} className={styles.select}>
        <option value="">Selecione a categoria</option>
        {categorias.map((c: any) => (<option key={c.id} value={c.id}>{c.nome}</option>))}
      </select>
      <p className={styles.typography.caption + ' mt-1'}>A categoria filtra as funcoes e os templates abaixo.</p>
    </div>
    <div>
      <label className={styles.label}>Funcao *</label>
      <select value={form.funcaoId ?? ''} onChange={e => setForm({ ...form, funcaoId: Number(e.target.value) || null })} disabled={!categoriaId || carregandoFuncoes} className={styles.select}>
        <option value="">{!categoriaId ? 'Escolha a categoria primeiro' : carregandoFuncoes ? 'Carregando funcoes...' : 'Selecione a funcao'}</option>
        {funcoes.map((f: any) => (<option key={f.id} value={f.id}>{f.nome}</option>))}
      </select>
    </div>
    <div>
      <label className={styles.label}>Template de vaga (opcional)</label>
      <select value="" onChange={(e) => aplicarTemplate(e.target.value)} disabled={!categoriaId} className={styles.select}>
        <option value="">{!categoriaId ? 'Escolha a categoria primeiro' : templates.length ? (form.funcaoId ? 'Escolha um template da funcao' : 'Escolha um template da categoria') : 'Nenhum template para esta categoria — preencha do zero'}</option>
        {templates.map((tpl: any) => (<option key={tpl.id} value={tpl.id}>{tpl.nome}</option>))}
      </select>
      <p className={styles.typography.caption + ' mt-1'}>O template preenche titulo e descricao (e a funcao, se ainda nao estiver escolhida). Os dias e turnos voce define na proxima etapa.</p>
    </div>
    <div>
      <label className={styles.label}>Titulo *</label>
      <input value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value.slice(0, 100) })} placeholder="Ex: Garçom sábado - Evento no Centro" className={styles.input} />
    </div>
    <div>
      <label className={styles.label}>Descricao *</label>
      <textarea value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value.slice(0, 500) })} rows={4} placeholder="Descreva o trabalho, uniforme, horário de chegada..." className={styles.textarea} />
    </div>
    <div className={styles.grid2Cols}>
      <div>
        <label className={styles.label}>Quantas pessoas a vaga precisa? *</label>
        <input type="number" min={1} max={20} value={form.quantidadeVagas} onChange={(e) => setForm({ ...form, quantidadeVagas: Number(e.target.value) })} className={styles.input} />
        <p className={styles.typography.caption + ' mt-1'}>1 = fluxo normal. Mais de 1 = seleção em lote + lista de espera.</p>
      </div>
      <div>
        <label className={styles.label}>Candidaturas até (opcional)</label>
        <input type="datetime-local" value={form.dataLimiteCandidatura} onChange={(e) => setForm({ ...form, dataLimiteCandidatura: e.target.value })} className={styles.input} />
        <p className={styles.typography.caption + ' mt-1'}>Vazio = até o início do primeiro turno.</p>
      </div>
    </div>
  </>);
}
