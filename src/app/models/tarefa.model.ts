export type CategoriaTarefa =
  | 'trabalho'
  | 'pessoal'
  | 'financeiro'
  | 'estudos'
  | 'comunicacao'
  | 'outro';

export type PrioridadeTarefa = 'baixa' | 'media' | 'alta';

export type EsforcoTarefa = 'baixo' | 'medio' | 'alto';

export type PrazoSugerido = 'hoje' | 'esta_semana' | 'sem_prazo';

export type StatusTarefa = 'a_fazer' | 'em_andamento' | 'concluido';

export interface Tarefa {
  titulo: string;
  categoria: CategoriaTarefa;
  prioridade: PrioridadeTarefa;
  esforco: EsforcoTarefa;
  prazoSugerido: PrazoSugerido;
  status: StatusTarefa;
}