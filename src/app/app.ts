import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Quadro } from './models/quadro.model';
import { StatusTarefa, Tarefa } from './models/tarefa.model';
import { GeminiService } from './services/gemini.service';
import { QuadrosService } from './services/quadro.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  textoTarefas = '';

  quadroAtual = signal<Quadro | null>(null);
  historico = signal<Quadro[]>([]);
  carregando = signal(false);
  salvando = signal(false);
  erro = signal<string | null>(null);

  constructor(
    private geminiService: GeminiService,
    private quadrosService: QuadrosService
  ) {}

  async ngOnInit() {
    await this.carregarHistorico();
  }

  async organizarComIA() {
    if (!this.textoTarefas.trim()) {
      this.erro.set('Digite algumas tarefas antes de organizar.');
      return;
    }

    try {
      this.carregando.set(true);
      this.erro.set(null);

      const quadro = await this.geminiService.organizarTarefas(
        this.textoTarefas
      );

      this.quadroAtual.set(quadro);
    } catch (error) {
      console.error(error);
      this.erro.set('Não foi possível organizar as tarefas. Tente novamente.');
    } finally {
      this.carregando.set(false);
    }
  }

  tarefasPorStatus(status: StatusTarefa): Tarefa[] {
    const quadro = this.quadroAtual();

    if (!quadro) {
      return [];
    }

    return quadro.tarefas.filter((tarefa) => tarefa.status === status);
  }

  moverTarefa(tarefa: Tarefa, novoStatus: StatusTarefa) {
    const quadro = this.quadroAtual();

    if (!quadro) {
      return;
    }

    const tarefasAtualizadas = quadro.tarefas.map((item) => {
      if (item.titulo === tarefa.titulo) {
        return {
          ...item,
          status: novoStatus,
        };
      }

      return item;
    });

    this.quadroAtual.set({
      ...quadro,
      tarefas: tarefasAtualizadas,
    });
  }

  async salvarQuadro() {
    const quadro = this.quadroAtual();

    if (!quadro) {
      this.erro.set('Nenhum quadro para salvar.');
      return;
    }

    try {
      this.salvando.set(true);
      this.erro.set(null);

      await this.quadrosService.salvarQuadro(quadro);
      await this.carregarHistorico();
    } catch (error) {
      console.error(error);
      this.erro.set('Não foi possível salvar o quadro.');
    } finally {
      this.salvando.set(false);
    }
  }

  async carregarHistorico() {
    try {
      const quadros = await this.quadrosService.listarQuadros();
      this.historico.set(quadros);
    } catch (error) {
      console.error(error);
      this.erro.set('Não foi possível carregar o histórico.');
    }
  }

  abrirQuadro(quadro: Quadro) {
    this.quadroAtual.set(quadro);
  }
}