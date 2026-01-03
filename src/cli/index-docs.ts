#!/usr/bin/env node

import { TextFileLoader } from '../loaders/TextFileLoader';
import { NotionLoader } from '../loaders/NotionLoader';
import { EmbeddingService } from '../services/EmbeddingService';
import { VectorStore } from '../services/VectorStore';
import { config, validateConfig } from '../utils/config';
import { DocumentLoader } from '../types';

/**
 * CLI tool to index documents into the vector store
 */
async function main() {
  console.log('🤖 GigBot Documentation Indexer\n');

  try {
    // Validate configuration
    console.log('Validating configuration...');
    validateConfig();

    // Initialize services
    console.log('Initializing services...');
    const embeddingService = new EmbeddingService();
    const vectorStore = new VectorStore(embeddingService);
    await vectorStore.initialize();

    // Select document loader based on configuration
    let loader: DocumentLoader;
    if (config.documentSource === 'notion') {
      console.log('Using Notion as document source');
      loader = new NotionLoader();
    } else {
      console.log('Using text files as document source');
      loader = new TextFileLoader();
    }

    // Load documents
    console.log('\nLoading documents...');
    const chunks = await loader.loadDocuments();

    if (chunks.length === 0) {
      console.warn('\n⚠️  No documents found to index');
      console.log('Please add documents to the source before indexing');
      process.exit(1);
    }

    // Index documents
    console.log('\nIndexing documents...');
    await vectorStore.indexDocuments(chunks);

    // Show stats
    const stats = await vectorStore.getStats();
    console.log('\n✅ Indexing complete!');
    console.log(`📊 Total chunks indexed: ${stats.count}`);
    console.log(`📁 Source: ${loader.getSourceType()}`);
  } catch (error) {
    console.error('\n❌ Error during indexing:', error);
    process.exit(1);
  }
}

main();
