#!/usr/bin/env node

import { App } from '@slack/bolt';
import { config, validateConfig } from '../utils/config';
import { EmbeddingService } from '../services/EmbeddingService';
import { VectorStore } from '../services/VectorStore';
import { LLMService } from '../services/LLMService';
import { QueryEngine } from '../services/QueryEngine';

/**
 * Slack bot integration for GigBot
 */
async function main() {
  console.log('🤖 GigBot Slack Bot Starting...\n');

  try {
    // Validate configuration
    validateConfig();

    if (!config.slackBotToken || !config.slackAppToken) {
      throw new Error('Slack tokens not configured. Please set SLACK_BOT_TOKEN and SLACK_APP_TOKEN');
    }

    // Initialize RAG services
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

    console.log(`✅ RAG system ready (${stats.count} chunks indexed)`);

    // Initialize Slack app
    const app = new App({
      token: config.slackBotToken,
      signingSecret: config.slackSigningSecret,
      socketMode: true,
      appToken: config.slackAppToken,
    });

    // Handle app mentions
    app.event('app_mention', async ({ event, client, say }) => {
      try {
        console.log(`\n📩 Received mention from ${event.user}`);

        // Remove bot mention from text
        const question = event.text.replace(/<@[A-Z0-9]+>/g, '').trim();

        if (!question) {
          await say({
            text: "Hi! Ask me anything about GigBanc's documentation!",
            thread_ts: event.ts,
          });
          return;
        }

        console.log(`❓ Question: "${question}"`);

        // Show typing indicator
        await client.chat.postMessage({
          channel: event.channel,
          text: '🤔 Thinking...',
          thread_ts: event.ts,
        });

        // Query the documentation
        const result = await queryEngine.query(question);

        // Format sources
        let responseText = result.answer;
        if (result.sources.length > 0) {
          responseText += '\n\n*Sources:*\n';
          result.sources.forEach((source, index) => {
            responseText += `${index + 1}. ${source.title || source.source}\n`;
          });
        }

        // Send response
        await say({
          text: responseText,
          thread_ts: event.ts,
        });

        console.log('✅ Response sent');
      } catch (error) {
        console.error('Error handling mention:', error);
        await say({
          text: '❌ Sorry, I encountered an error processing your question. Please try again.',
          thread_ts: event.ts,
        });
      }
    });

    // Handle direct messages
    app.event('message', async ({ event, say }) => {
      // Ignore bot messages and threaded messages
      if ((event as any).subtype || (event as any).thread_ts) {
        return;
      }

      try {
        const question = (event as any).text?.trim();

        if (!question) {
          return;
        }

        console.log(`\n💬 DM from ${(event as any).user}: "${question}"`);

        // Query the documentation
        const result = await queryEngine.query(question);

        // Format sources
        let responseText = result.answer;
        if (result.sources.length > 0) {
          responseText += '\n\n*Sources:*\n';
          result.sources.forEach((source, index) => {
            responseText += `${index + 1}. ${source.title || source.source}\n`;
          });
        }

        await say(responseText);
        console.log('✅ Response sent');
      } catch (error) {
        console.error('Error handling DM:', error);
        await say('❌ Sorry, I encountered an error processing your question. Please try again.');
      }
    });

    // Start the app
    await app.start();

    console.log('\n✅ Slack bot is running!');
    console.log('   Press Ctrl+C to stop\n');
  } catch (error) {
    console.error('\n❌ Error starting Slack bot:', error);
    process.exit(1);
  }
}

main();
