#!/usr/bin/env node

import cron from 'node-cron';
import { config, validateConfig } from './utils/config';
import { indexDocuments } from './utils/indexer';

/**
 * Main entry point with automatic scheduled indexing
 */
async function main() {
  console.log('> GigBot Service Starting...\n');

  try {
    // Validate configuration
    console.log('Validating configuration...');
    validateConfig();

    // Run initial indexing
    console.log('\nRunning initial indexing...');
    await indexDocuments();

    // Set up scheduled indexing if configured
    if (config.indexSchedule) {
      console.log(`\nð Scheduled indexing enabled: ${config.indexSchedule}`);
      console.log('   (Cron format: minute hour day month weekday)');

      cron.schedule(config.indexSchedule, async () => {
        console.log(`\nð Scheduled indexing triggered at ${new Date().toISOString()}`);
        try {
          await indexDocuments();
        } catch (error) {
          console.error('Error during scheduled indexing:', error);
        }
      });

      console.log('\n GigBot service is running');
      console.log('   Press Ctrl+C to stop\n');

      // Keep the process running
      process.on('SIGINT', () => {
        console.log('\n\n=K Shutting down GigBot service...');
        process.exit(0);
      });
    } else {
      console.log('\n Initial indexing complete');
      console.log('   Scheduled indexing is disabled');
      process.exit(0);
    }
  } catch (error) {
    console.error('\nL Error:', error);
    process.exit(1);
  }
}

main();
