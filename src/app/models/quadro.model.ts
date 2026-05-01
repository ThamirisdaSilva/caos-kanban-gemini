import { Tarefa } from './tarefa.model';

export interface Quadro {
  id?: string;
  tituloQuadro: string;
  tarefas: Tarefa[];
  criadoEm?: string;
}