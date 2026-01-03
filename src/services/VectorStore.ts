import { ChromaClient, Collection } from 'chromadb';
import { DocumentChunk } from '../types';
import { getVectorStorePath } from '../utils/config';
import { EmbeddingService } from './EmbeddingService';

/**
 * Vector store service using ChromaDB
 */
export class VectorStore {
  private client: ChromaClient;
  private collection: Collection | null = null;
  private readonly collectionName = 'gigbot_docs';
  private readonly embeddingService: EmbeddingService;

  constructor(embeddingService: EmbeddingService) {
    this.embeddingService = embeddingService;
    this.client = new ChromaClient({
      path: getVectorStorePath(),
    });
  }

  /**
   * Initialize the vector store and collection
   */
  async initialize(): Promise<void> {
    try {
      // Try to get existing collection
      this.collection = await this.client.getCollection({
        name: this.collectionName,
      });
      console.log('Using existing collection');
    } catch {
      // Create new collection if it doesn't exist
      this.collection = await this.client.createCollection({
        name: this.collectionName,
        metadata: { description: 'GigBot documentation chunks' },
      });
      console.log('Created new collection');
    }
  }

  /**
   * Index documents into the vector store
   */
  async indexDocuments(chunks: DocumentChunk[]): Promise<void> {
    if (!this.collection) {
      throw new Error('Vector store not initialized. Call initialize() first.');
    }

    console.log(`Indexing ${chunks.length} chunks...`);

    // Clear existing documents
    await this.clearCollection();

    if (chunks.length === 0) {
      console.log('No chunks to index');
      return;
    }

    // Generate embeddings for all chunks
    const texts = chunks.map((chunk) => chunk.content);
    console.log('Generating embeddings...');
    const embeddings = await this.embeddingService.embedBatch(texts);

    // Prepare data for ChromaDB
    const ids = chunks.map((chunk) => chunk.id);
    const metadatas = chunks.map((chunk) => ({
      source: chunk.metadata.source,
      title: chunk.metadata.title || '',
      pageId: chunk.metadata.pageId || '',
      chunkIndex: chunk.metadata.chunkIndex || 0,
      totalChunks: chunk.metadata.totalChunks || 0,
    }));
    const documents = chunks.map((chunk) => chunk.content);

    // Add to collection in batches
    const batchSize = 100;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const end = Math.min(i + batchSize, chunks.length);
      console.log(`Adding batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunks.length / batchSize)}`);

      await this.collection.add({
        ids: ids.slice(i, end),
        embeddings: embeddings.slice(i, end),
        metadatas: metadatas.slice(i, end),
        documents: documents.slice(i, end),
      });
    }

    console.log(`Successfully indexed ${chunks.length} chunks`);
  }

  /**
   * Search for similar documents
   */
  async search(query: string, topK: number = 5): Promise<DocumentChunk[]> {
    if (!this.collection) {
      throw new Error('Vector store not initialized. Call initialize() first.');
    }

    // Generate query embedding
    const queryEmbedding = await this.embeddingService.embed(query);

    // Search in vector store
    const results = await this.collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: topK,
    });

    // Convert results to DocumentChunks
    const chunks: DocumentChunk[] = [];

    if (results.ids[0]) {
      for (let i = 0; i < results.ids[0].length; i++) {
        const metadata = results.metadatas[0][i];
        const document = results.documents[0][i];

        if (metadata && document) {
          chunks.push({
            id: results.ids[0][i],
            content: document,
            metadata: {
              source: (metadata as any).source || '',
              title: (metadata as any).title || '',
              pageId: (metadata as any).pageId || '',
              chunkIndex: (metadata as any).chunkIndex || 0,
              totalChunks: (metadata as any).totalChunks || 0,
            },
          });
        }
      }
    }

    return chunks;
  }

  /**
   * Clear all documents from the collection
   */
  private async clearCollection(): Promise<void> {
    if (!this.collection) {
      return;
    }

    try {
      // Delete and recreate collection
      await this.client.deleteCollection({ name: this.collectionName });
      this.collection = await this.client.createCollection({
        name: this.collectionName,
        metadata: { description: 'GigBot documentation chunks' },
      });
      console.log('Cleared existing documents');
    } catch (error) {
      console.error('Error clearing collection:', error);
    }
  }

  /**
   * Get collection statistics
   */
  async getStats(): Promise<{ count: number }> {
    if (!this.collection) {
      throw new Error('Vector store not initialized. Call initialize() first.');
    }

    const count = await this.collection.count();
    return { count };
  }
}
