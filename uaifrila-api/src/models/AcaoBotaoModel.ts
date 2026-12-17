import { BaseModel, Column } from "./BaseModel";
// Tabela: slide_acoes_botao (ver CRIAR_slide_acoes_botao_e_landing_slides.sql).
// Uma linha = um botao possivel do slide. O slide aponta para ca pela
// chave (landing_slides.acao_botao -> slide_acoes_botao.chave).
// destino_site / destino_app: para onde o botao leva em cada plataforma.
// Formato "tela" ou "tela:parametro" — ex.: site "cadastro:FREELA",
// app "Cadastro:FREELA". A diferenca site x app mora AQUI, nao em
// codigo fixo: no site "mural" abre o Mural; no app leva para Login.
export class AcaoBotaoModel extends BaseModel {
  static tableName = "slide_acoes_botao";
  @Column({ name: "id", primaryKey: true, autoIncrement: true }) id!: number;
  @Column({ name: "chave" }) chave!: string;
  @Column({ name: "rotulo" }) rotulo: string = "";
  @Column({ name: "descricao" }) descricao: string = "";
  @Column({ name: "icone" }) icone: string = "";
  @Column({ name: "destino_site" }) destinoSite: string = "";
  @Column({ name: "destino_app" }) destinoApp: string = "";
  @Column({ name: "ativo", type: "boolean" }) ativo: boolean = true;
  @Column({ name: "ordem", type: "int" }) ordem: number = 1;
  @Column({ name: "criado_em", type: "timestamp" }) criadoEm?: Date;
  @Column({ name: "atualizado_em", type: "timestamp" }) atualizadoEm?: Date;
  constructor(data?: any) { super(); this.fill(data); }
}
