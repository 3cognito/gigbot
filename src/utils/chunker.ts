import { DocumentChunk, DocumentMetadata, ChunkConfig } from '../types';
import { randomUUID } from 'crypto';

/**
 * Default chunk configuration
 */
export const DEFAULT_CHUNK_CONFIG: ChunkConfig = {
  chunkSize: 1000, // ~200-250 tokens
  chunkOverlap: 200, // ~40-50 tokens overlap
};

/**
 * Split text into overlapping chunks
 */
export function chunkText(
  text: string,
  metadata: DocumentMetadata,
  config: ChunkConfig = DEFAULT_CHUNK_CONFIG
): DocumentChunk[] {
  const { chunkSize, chunkOverlap } = config;
  const chunks: DocumentChunk[] = [];

  // Remove excessive whitespace
  const cleanedText = text.replace(/\s+/g, ' ').trim();

  if (cleanedText.length === 0) {
    return chunks;
  }

  let startIndex = 0;
  let chunkIndex = 0;

  while (startIndex < cleanedText.length) {
    const endIndex = Math.min(startIndex + chunkSize, cleanedText.length);
    let chunkText = cleanedText.substring(startIndex, endIndex);

    // Try to break at sentence boundaries if not at the end
    if (endIndex < cleanedText.length) {
      const lastPeriod = chunkText.lastIndexOf('. ');
      const lastNewline = chunkText.lastIndexOf('\n');
      const breakPoint = Math.max(lastPeriod, lastNewline);

      if (breakPoint > chunkSize * 0.5) {
        // Only break if we're past halfway through the chunk
        chunkText = chunkText.substring(0, breakPoint + 1);
      }
    }

    chunks.push({
      id: randomUUID(),
      content: chunkText.trim(),
      metadata: {
        ...metadata,
        chunkIndex,
        totalChunks: 0, // Will be updated after all chunks are created
      },
    });

    startIndex += chunkText.length - chunkOverlap;
    chunkIndex++;
  }

  // Update total chunks count
  chunks.forEach((chunk) => {
    chunk.metadata.totalChunks = chunks.length;
  });

  return chunks;
}

/**
 * Extract title from text content (first line or first heading)
 */
export function extractTitle(text: string): string {
  const lines = text.split('\n').filter((line) => line.trim());

  if (lines.length === 0) {
    return 'Untitled';
  }

  const firstLine = lines[0].trim();

  // Check for markdown heading
  const headingMatch = firstLine.match(/^#+\s+(.+)$/);
  if (headingMatch) {
    return headingMatch[1];
  }

  // Use first line, truncated if too long
  return firstLine.length > 100 ? firstLine.substring(0, 100) + '...' : firstLine;
}
