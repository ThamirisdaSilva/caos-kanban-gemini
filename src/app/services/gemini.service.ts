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