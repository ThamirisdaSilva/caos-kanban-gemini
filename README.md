# PASSO A PASSO — ANGULAR + GEMINI + FIREBASE COM VISUAL PÓS TECH

## 1. Criar projeto Angular

ng new caos-kanban-gemini --routing=false --style=css --ssr=false

Quando perguntar:

Do you want to create a 'zoneless' application without zone.js? (y/N)

Responder:

N

## 2. Entrar no projeto

cd caos-kanban-gemini

## 3. Instalar dependências

npm install @google/genai firebase

## 4. Criar pastas

mkdir src/app/models
mkdir src/app/services
mkdir src/environments

## 5. ARQUIVO: src/styles.css

```css
html,
body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background: #000000;
}

body {
  overflow-x: hidden;
}
```

## 6. ARQUIVO: src/environments/environment.ts

```ts
export const environment = {
  production: false,

  geminiApiKey: 'COLE_A_CHAVE_DO_GEMINI_AQUI',

  firebaseConfig: {
    apiKey: 'AIzaSyDi6tzn1rI0k5v8XFfbhYkBdn94hpXlfUY',
    authDomain: 'painel-credito.firebaseapp.com',
    projectId: 'painel-credito',
    storageBucket: 'painel-credito.firebasestorage.app',
    messagingSenderId: '564719325241',
    appId: '1:564719325241:web:e26162dd98d855ad5d3de8',
  },
};
```

## 7. ARQUIVO: src/app/models/tarefa.model.ts

```ts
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
```

## 8. ARQUIVO: src/app/models/quadro.model.ts

```ts
import { Tarefa } from './tarefa.model';

export interface Quadro {
  id?: string;
  tituloQuadro: string;
  tarefas: Tarefa[];
  criadoEm?: string;
}
```

## 9. ARQUIVO: src/app/services/gemini.service.ts

```ts
import { Injectable } from '@angular/core';
import { GoogleGenAI } from '@google/genai';
import { environment } from '../../environments/environment';
import { Quadro } from '../models/quadro.model';

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  private ai = new GoogleGenAI({
    apiKey: environment.geminiApiKey,
  });

  async organizarTarefas(textoUsuario: string): Promise<Quadro> {
    const prompt = this.criarPrompt(textoUsuario);

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const textoResposta = response.text ?? '';

    return this.converterRespostaParaQuadro(textoResposta);
  }

  private criarPrompt(textoUsuario: string): string {
    return `
Você é um assistente de produtividade.

Sua função é transformar uma lista bagunçada de tarefas em um quadro Kanban organizado.

Analise o texto enviado pelo usuário e extraia as tarefas.

Para cada tarefa, defina:

- titulo
- categoria
- prioridade
- esforco
- prazoSugerido
- status

Regras:

- Não invente tarefas que não estejam no texto.
- Se uma tarefa estiver pouco clara, reescreva de forma objetiva.
- Use categoria apenas entre: trabalho, pessoal, financeiro, estudos, comunicacao, outro.
- Use prioridade apenas entre: baixa, media, alta.
- Use esforco apenas entre: baixo, medio, alto.
- Use prazoSugerido apenas entre: hoje, esta_semana, sem_prazo.
- Use status sempre como: a_fazer.
- Responda apenas em JSON válido.
- Não use markdown.
- Não escreva explicações fora do JSON.

Formato esperado:

{
  "tituloQuadro": "string",
  "tarefas": [
    {
      "titulo": "string",
      "categoria": "trabalho | pessoal | financeiro | estudos | comunicacao | outro",
      "prioridade": "baixa | media | alta",
      "esforco": "baixo | medio | alto",
      "prazoSugerido": "hoje | esta_semana | sem_prazo",
      "status": "a_fazer"
    }
  ]
}

Texto do usuário:

${textoUsuario}
`;
  }

  private converterRespostaParaQuadro(resposta: string): Quadro {
    const respostaLimpa = resposta
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    return JSON.parse(respostaLimpa) as Quadro;
  }
}
```

## 10. ARQUIVO: src/app/services/quadros.service.ts

```ts
import { Injectable } from '@angular/core';
import { initializeApp } from 'firebase/app';
import {
  addDoc,
  collection,
  getDocs,
  getFirestore,
  orderBy,
  query,
} from 'firebase/firestore';

import { environment } from '../../environments/environment';
import { Quadro } from '../models/quadro.model';

@Injectable({
  providedIn: 'root',
})
export class QuadrosService {
  private app = initializeApp(environment.firebaseConfig);
  private db = getFirestore(this.app);
  private quadrosRef = collection(this.db, 'quadros');

  async salvarQuadro(quadro: Quadro): Promise<void> {
    await addDoc(this.quadrosRef, {
      ...quadro,
      criadoEm: new Date().toISOString(),
    });
  }

  async listarQuadros(): Promise<Quadro[]> {
    const consulta = query(this.quadrosRef, orderBy('criadoEm', 'desc'));
    const snapshot = await getDocs(consulta);

    return snapshot.docs.map((doc) => {
      return {
        id: doc.id,
        ...doc.data(),
      } as Quadro;
    });
  }
}
```

## 11. ARQUIVO: src/app/app.ts

```ts
import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Quadro } from './models/quadro.model';
import { StatusTarefa, Tarefa } from './models/tarefa.model';
import { GeminiService } from './services/gemini.service';
import { QuadrosService } from './services/quadros.service';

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
```

## 12. ARQUIVO: src/app/app.html

```html
<main class="page">
  <section class="hero">
    <p class="eyebrow">Gemini + Firebase + Angular</p>

    <h1>Do Caos ao Kanban</h1>

    <p class="subtitle">
      Cole uma lista bagunçada de tarefas e deixe o Gemini transformar tudo em
      um quadro visual organizado.
    </p>
  </section>

  <section class="panel">
    <label for="tarefas">Lista de tarefas</label>

    <textarea
      id="tarefas"
      [(ngModel)]="textoTarefas"
      rows="7"
      placeholder="Exemplo: revisar slides, responder mensagens, pagar conta, preparar demo..."
    ></textarea>

    <div class="actions">
      <button (click)="organizarComIA()" [disabled]="carregando()">
        {{ carregando() ? 'Organizando...' : 'Organizar com IA' }}
      </button>

      <button
        class="secondary"
        (click)="salvarQuadro()"
        [disabled]="!quadroAtual() || salvando()"
      >
        {{ salvando() ? 'Salvando...' : 'Salvar quadro' }}
      </button>
    </div>

    <p class="error" *ngIf="erro()">
      {{ erro() }}
    </p>
  </section>

  <section class="board" *ngIf="quadroAtual() as quadro">
    <div class="board-header">
      <h2>{{ quadro.tituloQuadro }}</h2>
      <span>{{ quadro.tarefas.length }} tarefas</span>
    </div>

    <div class="kanban">
      <section class="column">
        <h3>A fazer</h3>

        <article class="card" *ngFor="let tarefa of tarefasPorStatus('a_fazer')">
          <h4>{{ tarefa.titulo }}</h4>

          <div class="tags">
            <span>{{ tarefa.categoria }}</span>
            <span>Prioridade: {{ tarefa.prioridade }}</span>
            <span>Esforço: {{ tarefa.esforco }}</span>
            <span>Prazo: {{ tarefa.prazoSugerido }}</span>
          </div>

          <button class="small" (click)="moverTarefa(tarefa, 'em_andamento')">
            Mover para andamento
          </button>
        </article>
      </section>

      <section class="column">
        <h3>Em andamento</h3>

        <article
          class="card"
          *ngFor="let tarefa of tarefasPorStatus('em_andamento')"
        >
          <h4>{{ tarefa.titulo }}</h4>

          <div class="tags">
            <span>{{ tarefa.categoria }}</span>
            <span>Prioridade: {{ tarefa.prioridade }}</span>
            <span>Esforço: {{ tarefa.esforco }}</span>
            <span>Prazo: {{ tarefa.prazoSugerido }}</span>
          </div>

          <button class="small" (click)="moverTarefa(tarefa, 'concluido')">
            Concluir
          </button>
        </article>
      </section>

      <section class="column">
        <h3>Concluído</h3>

        <article
          class="card"
          *ngFor="let tarefa of tarefasPorStatus('concluido')"
        >
          <h4>{{ tarefa.titulo }}</h4>

          <div class="tags">
            <span>{{ tarefa.categoria }}</span>
            <span>Prioridade: {{ tarefa.prioridade }}</span>
            <span>Esforço: {{ tarefa.esforco }}</span>
            <span>Prazo: {{ tarefa.prazoSugerido }}</span>
          </div>
        </article>
      </section>
    </div>
  </section>

  <section class="history">
    <h2>Quadros salvos</h2>

    <p *ngIf="historico().length === 0">
      Nenhum quadro salvo ainda.
    </p>

    <article class="history-card" *ngFor="let quadro of historico()">
      <div>
        <h3>{{ quadro.tituloQuadro }}</h3>
        <p>{{ quadro.tarefas.length }} tarefas</p>
      </div>

      <button class="small" (click)="abrirQuadro(quadro)">
        Abrir
      </button>
    </article>
  </section>
</main>
```

## 13. ARQUIVO: src/app/app.css

```css
:host {
  display: block;
  min-height: 100vh;
  background: #000000;
  color: #f5f5f5;
  font-family: "Inter", "Helvetica Neue", Arial, sans-serif;
}

* {
  box-sizing: border-box;
}

.page {
  width: min(1240px, calc(100% - 96px));
  margin: 0 auto;
  padding: 56px 0;
}

.hero {
  min-height: 250px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.18);
  margin-bottom: 36px;
}

.eyebrow {
  margin: 0 0 24px;
  color: #ff005c;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

h1 {
  max-width: 820px;
  margin: 0;
  color: #e7e7e7;
  font-size: clamp(2.2rem, 3.4vw, 3.8rem);
  font-weight: 200;
  line-height: 1.08;
  letter-spacing: 0.025em;
  text-transform: uppercase;
}

.subtitle {
  max-width: 760px;
  margin: 22px 0 0;
  color: #a7a7a7;
  font-size: clamp(0.95rem, 1.1vw, 1.1rem);
  font-weight: 300;
  line-height: 1.6;
}

.panel,
.board,
.history {
  background: transparent;
  border-radius: 0;
  padding: 34px 0;
  margin-bottom: 42px;
  box-shadow: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.16);
}

label,
.history h2,
.board-header h2 {
  display: block;
  margin: 0 0 18px;
  color: #ffffff;
  font-size: 0.98rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

textarea {
  width: 100%;
  min-height: 180px;
  resize: vertical;
  background: #050505;
  color: #f5f5f5;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 0;
  padding: 22px;
  font-size: 1rem;
  line-height: 1.6;
  outline: none;
}

textarea::placeholder {
  color: #6f6f6f;
}

textarea:focus {
  border-color: #ff005c;
  box-shadow: 0 0 0 1px rgba(255, 0, 92, 0.45);
}

.actions {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  margin-top: 22px;
}

button {
  min-width: 180px;
  border: 1px solid #ff005c;
  border-radius: 0;
  padding: 14px 22px;
  background: transparent;
  color: #ffffff;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  transition: 0.2s ease;
}

button:hover:not(:disabled) {
  background: #ff005c;
  color: #ffffff;
}

button:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

button.secondary {
  border-color: rgba(255, 255, 255, 0.38);
  color: #d7d7d7;
}

button.secondary:hover:not(:disabled) {
  border-color: #ff005c;
  background: #ff005c;
  color: #ffffff;
}

button.small {
  min-width: auto;
  width: fit-content;
  margin-top: 18px;
  padding: 10px 13px;
  font-size: 0.68rem;
}

.error {
  margin-top: 18px;
  color: #ff005c;
  font-size: 0.95rem;
  font-weight: 700;
}

.board-header {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 20px;
  margin-bottom: 28px;
}

.board-header h2 {
  margin: 0;
}

.board-header span {
  color: #ff005c;
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.kanban {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
}

.column {
  min-height: 320px;
  padding: 26px 28px;
  background: transparent;
  border-radius: 0;
  border-right: 1px solid rgba(255, 255, 255, 0.16);
}

.column:last-child {
  border-right: none;
}

.column h3 {
  margin: 0 0 24px;
  color: #ffffff;
  font-size: 0.88rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.card {
  background: #050505;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-left: 2px solid #ff005c;
  border-radius: 0;
  padding: 20px;
  margin-bottom: 16px;
  transition: 0.2s ease;
}

.card:hover {
  border-color: rgba(255, 0, 92, 0.65);
  transform: translateY(-2px);
}

.card h4 {
  margin: 0 0 18px;
  color: #eeeeee;
  font-size: 1.25rem;
  font-weight: 300;
  line-height: 1.25;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tags span {
  width: fit-content;
  border-radius: 0;
  padding: 6px 9px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #b8b8b8;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.history {
  border-bottom: none;
}

.history > p {
  color: #8b8b8b;
}

.history-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  margin-top: 0;
  padding: 22px 0;
  border: none;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0;
}

.history-card h3 {
  margin: 0;
  color: #e7e7e7;
  font-size: 1.5rem;
  font-weight: 300;
}

.history-card p {
  margin: 6px 0 0;
  color: #ff005c;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

@media (max-width: 980px) {
  .hero {
    min-height: auto;
    padding: 60px 0;
  }

  .kanban {
    grid-template-columns: 1fr;
  }

  .column {
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.16);
  }

  .column:last-child {
    border-bottom: none;
  }

  .board-header {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 640px) {
  .page {
    width: min(100% - 28px, 1400px);
    padding-top: 24px;
  }

  h1 {
    font-size: 2.25rem;
  }

  .panel,
  .board,
  .history {
    padding: 26px 0;
  }

  .actions {
    flex-direction: column;
  }

  button {
    width: 100%;
  }

  .history-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
```

## 14. ARQUIVO: src/main.ts

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
```

## 15. ARQUIVO: src/app/app.config.ts

```ts
import { ApplicationConfig } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [],
};
```

## 16. Rodar o projeto

ng serve

## 17. Abrir no navegador

http://localhost:4200

## 18. Testar com este texto

Tenho que revisar os slides da palestra, responder o Victor, montar a oficina de Gemini, pagar a internet, buscar as meninas na escola, separar o repositório da demo e revisar o material de sábado.

## 19. Criar Firestore

Firebase Console
Firestore Database
Criar banco de dados
Modo de teste
Escolher região
Criar

## 20. Ajustar Rules do Firestore para teste

Firebase Console
Firestore Database
Rules

```js
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

Publish

## 21. Testar salvar quadro

Salvar quadro

## 22. Conferir no Firebase

Firestore Database
quadros
documento criado

## 23. Testar histórico

Recarregar a página
Verificar seção Quadros salvos
