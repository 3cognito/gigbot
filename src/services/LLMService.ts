import OpenAI from 'openai';
import { config } from '../utils/config';
import { DocumentChunk } from '../types';

/**
 * Service for generating responses using OpenAI LLM
 */
export class LLMService {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(apiKey?: string, model?: string) {
    this.client = new OpenAI({
      apiKey: apiKey || config.openaiApiKey,
    });
    this.model = model || config.llmModel;
  }

  /**
   * Generate an answer based on context and question
   */
  async generateAnswer(
    question: string,
    context: DocumentChunk[],
    temperature: number = 0.7
  ): Promise<string> {
    try {
      const systemPrompt = this.buildSystemPrompt();
      const userPrompt = this.buildUserPrompt(question, context);

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature,
      });

      return response.choices[0]?.message?.content || 'No response generated';
    } catch (error) {
      console.error('Error generating answer:', error);
      throw error;
    }
  }

  /**
   * Build system prompt for the LLM
   */
  private buildSystemPrompt(): string {
    return `You are GigBot, a helpful assistant that answers questions about GigBanc's internal documentation.

Your role is to:
1. Answer questions accurately based on the provided documentation context
2. If the answer is not in the context, say so clearly - don't make up information
3. Cite sources by mentioning the document title when relevant
4. Be concise but thorough in your responses
5. Use a professional and friendly tone

When you don't know the answer, suggest how the user might find the information or who they could ask.`;
  }

  /**
   * Build user prompt with question and context
   */
  private buildUserPrompt(question: string, context: DocumentChunk[]): string {
    const contextText = context
      .map((chunk, index) => {
        const source = chunk.metadata.title || chunk.metadata.source;
        return `[Document ${index + 1}: ${source}]\n${chunk.content}`;
      })
      .join('\n\n---\n\n');

    return `Based on the following documentation, please answer the question.

DOCUMENTATION:
${contextText}

QUESTION: ${question}

ANSWER:`;
  }
}
