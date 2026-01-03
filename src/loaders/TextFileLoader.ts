import { DocumentLoader, DocumentChunk, DocumentMetadata } from '../types';
import { chunkText, extractTitle } from '../utils/chunker';
import { getTextFilesPath } from '../utils/config';
import fs from 'fs/promises';
import path from 'path';

/**
 * Loads documents from text files in a directory
 */
export class TextFileLoader implements DocumentLoader {
  private readonly directoryPath: string;

  constructor(directoryPath?: string) {
    this.directoryPath = directoryPath || getTextFilesPath();
  }

  async loadDocuments(): Promise<DocumentChunk[]> {
    console.log(`Loading documents from: ${this.directoryPath}`);

    try {
      const files = await this.getTextFiles(this.directoryPath);
      console.log(`Found ${files.length} text files`);

      const allChunks: DocumentChunk[] = [];

      for (const filePath of files) {
        const chunks = await this.processFile(filePath);
        allChunks.push(...chunks);
      }

      console.log(`Created ${allChunks.length} chunks from ${files.length} files`);
      return allChunks;
    } catch (error) {
      console.error('Error loading documents:', error);
      throw error;
    }
  }

  getSourceType(): string {
    return 'text-files';
  }

  /**
   * Recursively get all text files from directory
   */
  private async getTextFiles(dir: string): Promise<string[]> {
    const textFiles: string[] = [];

    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
          const subFiles = await this.getTextFiles(fullPath);
          textFiles.push(...subFiles);
        } else if (entry.isFile() && this.isTextFile(entry.name)) {
          textFiles.push(fullPath);
        }
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        console.warn(`Directory not found: ${dir}`);
        return [];
      }
      throw error;
    }

    return textFiles;
  }

  /**
   * Check if file is a text file based on extension
   */
  private isTextFile(filename: string): boolean {
    const textExtensions = ['.txt', '.md', '.markdown', '.text'];
    const ext = path.extname(filename).toLowerCase();
    return textExtensions.includes(ext);
  }

  /**
   * Process a single file into chunks
   */
  private async processFile(filePath: string): Promise<DocumentChunk[]> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const stats = await fs.stat(filePath);

      const metadata: DocumentMetadata = {
        source: filePath,
        title: extractTitle(content) || path.basename(filePath),
        lastModified: stats.mtime,
      };

      return chunkText(content, metadata);
    } catch (error) {
      console.error(`Error processing file ${filePath}:`, error);
      return [];
    }
  }
}
