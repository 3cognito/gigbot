#!/usr/bin/env node

import * as readline from 'readline';
import { EmbeddingService } from '../services/EmbeddingService';
import { VectorStore } from '../services/VectorStore';
import { LLMService } from '../services/LLMService';
import { QueryEngine } from '../services/QueryEngine';
import { validateConfig } from '../utils/config';

/**
 * CLI tool for interactive querying
 */
async function main() {
  console.log('🤖 GigBot Query Interface\n');

  try {
    // Validate configuration
    validateConfig();

    // Initialize services
    console.log('Initializing services...');
    const embeddingService = new EmbeddingService();
    const vectorStore = new VectorStore(embeddingService);
    await vectorStore.initialize();

    const llmService = new LLMService();
    const queryEngine = new QueryEngine(vectorStore, llmService);

    // Check if documents are indexed
    const stats = await vectorStore.getStats();
    if (stats.count === 0) {
      console.error('❌ No documents indexed. Please run indexing first:');
      console.log('   npm run index\n');
      process.exit(1);
    }

    console.log(`✅ Ready! (${stats.count} chunks indexed)\n`);

    // Interactive query loop
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const askQuestion = () => {
      rl.question('❓ Your question (or "exit" to quit): ', async (question) => {
        if (question.toLowerCase() === 'exit' || question.toLowerCase() === 'quit') {
          console.log('\n👋 Goodbye!');
          rl.close();
          process.exit(0);
        }

        if (!question.trim()) {
          askQuestion();
          return;
        }

        try {
          const result = await queryEngine.query(question);

          console.log('\n💡 Answer:');
          console.log(result.answer);

          if (result.sources.length > 0) {
            console.log('\n📚 Sources:');
            result.sources.forEach((source, index) => {
              console.log(`  ${index + 1}. ${source.title || source.source}`);
            });
          }

          console.log('\n' + '─'.repeat(80) + '\n');
          askQuestion();
        } catch (error) {
          console.error('\n❌ Error processing query:', error);
          console.log('\n');
          askQuestion();
        }
      });
    };

    askQuestion();
  } catch (error) {
    console.error('\n❌ Error initializing query interface:', error);
    process.exit(1);
  }
}

main();
