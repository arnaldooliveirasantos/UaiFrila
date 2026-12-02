import { BaseModel, Column } from "./BaseModel";
// Tabela: landing_slides (ver MIGRACAO_slides.sql).
// Um slide = 1 card do carrossel da landing. A ordem define a importancia:
// menor ordem aparece primeiro. Slide inativo ou fora da janela de datas
// nao aparece na landing.
export class SlideModel extends BaseModel {
  static tableName = "landing_slides";
  @Column({ name: "id", primaryKey: true, autoIncrement: true }) id!: number;
  @Column({ name: "titulo" }) titulo!: string;
  @Column({ name: "subtitulo" }) subtitulo: string = "";
  @Column({ name: "descricao" }) descricao: string = "";
  @Column({ name: "imagem_url" }) imagemUrl: string = "";
  @Column({ name: "texto_botao" }) textoBotao: string = "Começar";
  // Acoes validas: cadastro-freela | cadastro-contratante | mural | login
  @Column({ name: "acao_botao" }) acaoBotao: string = "cadastro-freela";
  @Column({ name: "ordem", type: "int" }) ordem: number = 1;
  @Column({ name: "duracao_segundos", type: "int" }) duracaoSegundos: number = 5;
  @Column({ name: "ativo", type: "boolean" }) ativo: boolean = true;
  // "site", "app" ou "site,app" (texto simples, sem array no Postgres).
  @Column({ name: "visivel_em" }) visivelEm: string = "site,app";
  @Column({ name: "data_inicio", type: "date" }) dataInicio?: string | null;
  @Column({ name: "data_fim", type: "date" }) dataFim?: string | null;
  @Column({ name: "criado_em", type: "timestamp" }) criadoEm?: Date;
  @Column({ name: "atualizado_em", type: "timestamp" }) atualizadoEm?: Date;
  constructor(data?: any) { super(); this.fill(data); }
}
