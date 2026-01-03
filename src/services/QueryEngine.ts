import { QueryResult } from '../types';
import { VectorStore } from './VectorStore';
import { LLMService } from './LLMService';

/**
 * Main query engine that orchestrates the RAG pipeline
 */
export class QueryEngine {
  private readonly vectorStore: VectorStore;
  private readonly llmService: LLMService;
  private readonly topK: number;
  private readonly temperature: number;

  constructor(
    vectorStore: VectorStore,
    llmService: LLMService,
    topK: number = 5,
    temperature: number = 0.7
  ) {
    this.vectorStore = vectorStore;
    this.llmService = llmService;
    this.topK = topK;
    this.temperature = temperature;
  }

  /**
   * Query the documentation and generate an answer
   */
  async query(question: string): Promise<QueryResult> {
    console.log(`\nProcessing query: "${question}"`);

    // Step 1: Retrieve relevant chunks
    console.log('Searching for relevant documents...');
    const relevantChunks = await this.vectorStore.search(question, this.topK);

    if (relevantChunks.length === 0) {
      return {
        answer: "I couldn't find any relevant information in the documentation to answer your question. Please try rephrasing or contact the team for assistance.",
        sources: [],
        relevantChunks: [],
      };
    }

    console.log(`Found ${relevantChunks.length} relevant chunks`);

    // Step 2: Generate answer using LLM
    console.log('Generating answer...');
    const answer = await this.llmService.generateAnswer(
      question,
      relevantChunks,
      this.temperature
    );

    // Step 3: Extract unique sources
    const sources = this.extractUniqueSources(relevantChunks);

    return {
      answer,
      sources,
      relevantChunks,
    };
  }

  /**
   * Extract unique sources from chunks
   */
  private extractUniqueSources(chunks: any[]) {
    const seen = new Set<string>();
    const sources = [];

    for (const chunk of chunks) {
      const sourceKey = chunk.metadata.source;
      if (!seen.has(sourceKey)) {
        seen.add(sourceKey);
        sources.push(chunk.metadata);
      }
    }

    return sources;
  }
}
