import { TextFileLoader } from '../loaders/TextFileLoader';
import { NotionLoader } from '../loaders/NotionLoader';
import { EmbeddingService } from '../services/EmbeddingService';
import { VectorStore } from '../services/VectorStore';
import { config } from './config';
import { DocumentLoader } from '../types';

/**
 * Shared indexing logic used by CLI and scheduler
 */
export async function indexDocuments(): Promise<void> {
  console.log('🤖 Starting document indexing...');

  // Initialize services
  const embeddingService = new EmbeddingService();
  const vectorStore = new VectorStore(embeddingService);
  await vectorStore.initialize();

  // Select document loader
  let loader: DocumentLoader;
  if (config.documentSource === 'notion') {
    console.log('Using Notion as document source');
    loader = new NotionLoader();
  } else {
    console.log('Using text files as document source');
    loader = new TextFileLoader();
  }

  // Load and index documents
  const chunks = await loader.loadDocuments();

  if (chunks.length === 0) {
    console.warn('⚠️  No documents found to index');
    return;
  }

  await vectorStore.indexDocuments(chunks);

  const stats = await vectorStore.getStats();
  console.log('✅ Indexing complete!');
  console.log(`📊 Total chunks indexed: ${stats.count}`);
}
