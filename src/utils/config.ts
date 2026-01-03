import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

/**
 * Application configuration loaded from environment variables
 */
export const config = {
  // OpenAI
  openaiApiKey: process.env.OPENAI_API_KEY || '',

  // Notion
  notionApiKey: process.env.NOTION_API_KEY || '',
  notionDatabaseId: process.env.NOTION_DATABASE_ID || '',

  // Slack
  slackBotToken: process.env.SLACK_BOT_TOKEN || '',
  slackSigningSecret: process.env.SLACK_SIGNING_SECRET || '',
  slackAppToken: process.env.SLACK_APP_TOKEN || '',

  // Document source
  documentSource: (process.env.DOCUMENT_SOURCE || 'text-files') as 'text-files' | 'notion',
  textFilesPath: process.env.TEXT_FILES_PATH || './docs',

  // Vector store
  vectorStorePath: process.env.VECTOR_STORE_PATH || './data/chroma',

  // LLM configuration
  llmModel: process.env.LLM_MODEL || 'gpt-4o-mini',
  embeddingModel: process.env.EMBEDDING_MODEL || 'text-embedding-3-small',

  // Indexing schedule (cron format)
  indexSchedule: process.env.INDEX_SCHEDULE || '0 2 1 * *', // Monthly at 2am on the 1st
} as const;

/**
 * Validate required configuration
 */
export function validateConfig(): void {
  const errors: string[] = [];

  if (!config.openaiApiKey) {
    errors.push('OPENAI_API_KEY is required');
  }

  if (config.documentSource === 'notion') {
    if (!config.notionApiKey) {
      errors.push('NOTION_API_KEY is required when using Notion as document source');
    }
    if (!config.notionDatabaseId) {
      errors.push('NOTION_DATABASE_ID is required when using Notion as document source');
    }
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

/**
 * Get absolute path for text files
 */
export function getTextFilesPath(): string {
  return path.resolve(process.cwd(), config.textFilesPath);
}

/**
 * Get absolute path for vector store
 */
export function getVectorStorePath(): string {
  return path.resolve(process.cwd(), config.vectorStorePath);
}
