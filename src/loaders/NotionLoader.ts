import { Client } from '@notionhq/client';
import { DocumentLoader, DocumentChunk, DocumentMetadata } from '../types';
import { chunkText } from '../utils/chunker';
import { config } from '../utils/config';

/**
 * Loads documents from Notion database
 */
export class NotionLoader implements DocumentLoader {
  private readonly notion: Client;
  private readonly databaseId: string;

  constructor(apiKey?: string, databaseId?: string) {
    this.notion = new Client({
      auth: apiKey || config.notionApiKey,
    });
    this.databaseId = databaseId || config.notionDatabaseId;
  }

  async loadDocuments(): Promise<DocumentChunk[]> {
    console.log(`Loading documents from Notion database: ${this.databaseId}`);

    try {
      const pages = await this.getAllPages();
      console.log(`Found ${pages.length} Notion pages`);

      const allChunks: DocumentChunk[] = [];

      for (const page of pages) {
        const chunks = await this.processPage(page);
        allChunks.push(...chunks);
      }

      console.log(`Created ${allChunks.length} chunks from ${pages.length} pages`);
      return allChunks;
    } catch (error) {
      console.error('Error loading documents from Notion:', error);
      throw error;
    }
  }

  getSourceType(): string {
    return 'notion';
  }

  /**
   * Get all pages from the database
   */
  private async getAllPages(): Promise<any[]> {
    const pages: any[] = [];
    let cursor: string | undefined = undefined;

    do {
      const response: any = await this.notion.databases.query({
        database_id: this.databaseId,
        start_cursor: cursor,
      });

      pages.push(...response.results);
      cursor = response.has_more ? response.next_cursor : undefined;
    } while (cursor);

    return pages;
  }

  /**
   * Process a single Notion page into chunks
   */
  private async processPage(page: any): Promise<DocumentChunk[]> {
    try {
      const pageId = page.id;
      const title = this.extractPageTitle(page);

      // Get page content (blocks)
      const content = await this.getPageContent(pageId);

      if (!content || content.trim().length === 0) {
        console.warn(`Page ${pageId} has no content, skipping`);
        return [];
      }

      const metadata: DocumentMetadata = {
        source: `https://notion.so/${pageId.replace(/-/g, '')}`,
        title,
        pageId,
        lastModified: new Date(page.last_edited_time),
      };

      return chunkText(content, metadata);
    } catch (error) {
      console.error(`Error processing Notion page ${page.id}:`, error);
      return [];
    }
  }

  /**
   * Extract title from page properties
   */
  private extractPageTitle(page: any): string {
    const properties = page.properties;

    // Look for title property
    const titleProp = Object.values(properties).find(
      (prop: any) => prop.type === 'title'
    ) as any;

    if (titleProp?.title?.[0]?.plain_text) {
      return titleProp.title[0].plain_text;
    }

    return 'Untitled';
  }

  /**
   * Get page content by retrieving all blocks
   */
  private async getPageContent(pageId: string): Promise<string> {
    const blocks = await this.getAllBlocks(pageId);
    return this.blocksToText(blocks);
  }

  /**
   * Get all blocks from a page
   */
  private async getAllBlocks(blockId: string): Promise<any[]> {
    const blocks: any[] = [];
    let cursor: string | undefined = undefined;

    do {
      const response: any = await this.notion.blocks.children.list({
        block_id: blockId,
        start_cursor: cursor,
      });

      blocks.push(...response.results);
      cursor = response.has_more ? response.next_cursor : undefined;
    } while (cursor);

    return blocks;
  }

  /**
   * Convert Notion blocks to plain text
   */
  private blocksToText(blocks: any[]): string {
    const textParts: string[] = [];

    for (const block of blocks) {
      const text = this.blockToText(block);
      if (text) {
        textParts.push(text);
      }
    }

    return textParts.join('\n\n');
  }

  /**
   * Convert a single Notion block to text
   */
  private blockToText(block: any): string {
    const type = block.type;

    if (!block[type]) {
      return '';
    }

    const blockData = block[type];

    // Handle rich text content
    if (blockData.rich_text) {
      return blockData.rich_text.map((rt: any) => rt.plain_text).join('');
    }

    // Handle specific block types
    switch (type) {
      case 'paragraph':
      case 'heading_1':
      case 'heading_2':
      case 'heading_3':
      case 'bulleted_list_item':
      case 'numbered_list_item':
      case 'quote':
      case 'callout':
        return blockData.rich_text?.map((rt: any) => rt.plain_text).join('') || '';

      case 'code':
        return blockData.rich_text?.map((rt: any) => rt.plain_text).join('') || '';

      case 'divider':
        return '---';

      default:
        return '';
    }
  }
}
