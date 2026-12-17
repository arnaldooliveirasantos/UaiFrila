import { BaseModel, Column } from "./BaseModel";
// Banco: conversas(id,trampo_id,contratante_id,freela_id,ultima_mensagem_at,criado_em) - FK trampo_id -> trampos(id) apos migracao 01.
export class ConversaModel extends BaseModel {
  static tableName = "conversas";
  @Column({ name: "id", primaryKey: true, autoIncrement: true }) id!: number;
  @Column({ name: "trampo_id" }) trampoId!: number;
  @Column({ name: "contratante_id" }) contratanteId!: number;
  @Column({ name: "freela_id" }) freelaId!: number;
  @Column({ name: "ultima_mensagem_at", type: "timestamp" })
  ultimaMensagemAt?: Date;
  @Column({ name: "criado_em", type: "timestamp" }) createdAt?: Date;
  // Campos de leitura do chat (vem do JOIN em listarPorUsuario, nao sao
  // colunas da tabela): quem e a outra pessoa, titulo da vaga, ultima
  // mensagem e quantas nao lidas — para lista do chat no site e no app.
  outroId?: number;
  outroNome?: string;
  outroFoto?: string;
  trampoTitulo?: string;
  ultimaMensagemTexto?: string;
  naoLidas?: number;
  constructor(data?: any) {
    super();
    this.fill(data);
  }
  toPublic(): any {
    const base = super.toPublic();
    return {
      ...base,
      outro_id: this.outroId ?? null,
      outro_nome: this.outroNome ?? null,
      outro_foto: this.outroFoto ?? null,
      trampo_titulo: this.trampoTitulo ?? null,
      ultima_mensagem_texto: this.ultimaMensagemTexto ?? null,
      nao_lidas: Number(this.naoLidas ?? 0),
    };
  }
}
