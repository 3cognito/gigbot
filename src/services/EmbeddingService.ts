import OpenAI from 'openai';
import { config } from '../utils/config';

/**
 * Service for generating embeddings using OpenAI
 */
export class EmbeddingService {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(apiKey?: string, model?: string) {
    this.client = new OpenAI({
      apiKey: apiKey || config.openaiApiKey,
    });
    this.model = model || config.embeddingModel;
  }

  /**
   * Generate embedding for a single text
   */
  async embed(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw error;
    }
  }

  /**
   * Generate embeddings for multiple texts (batched)
   */
  async embedBatch(texts: string[]): Promise<number[][]> {
    try {
      // OpenAI allows up to 2048 inputs per request
      const batchSize = 2048;
      const embeddings: number[][] = [];

      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);

        console.log(`Embedding batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(texts.length / batchSize)}`);

        const response = await this.client.embeddings.create({
          model: this.model,
          input: batch,
        });

        embeddings.push(...response.data.map((d) => d.embedding));
      }

      return embeddings;
    } catch (error) {
      console.error('Error generating embeddings:', error);
      throw error;
    }
  }

  /**
   * Get the embedding dimension for the current model
   */
  getEmbeddingDimension(): number {
    // text-embedding-3-small: 1536 dimensions
    // text-embedding-3-large: 3072 dimensions
    // text-embedding-ada-002: 1536 dimensions
    if (this.model.includes('large')) {
      return 3072;
    }
    return 1536;
  }
}
