/**
 * Represents a document chunk with its content and metadata
 */
export interface DocumentChunk {
  id: string;
  content: string;
  metadata: DocumentMetadata;
}

/**
 * Metadata associated with a document
 */
export interface DocumentMetadata {
  source: string; // File path or Notion page URL
  title?: string;
  pageId?: string; // For Notion documents
  lastModified?: Date;
  chunkIndex?: number;
  totalChunks?: number;
}

/**
 * Configuration for document chunking
 */
export interface ChunkConfig {
  chunkSize: number; // Characters per chunk
  chunkOverlap: number; // Overlap between chunks
}

/**
 * Abstract interface for document loaders
 */
export interface DocumentLoader {
  /**
   * Load and chunk documents from the source
   */
  loadDocuments(): Promise<DocumentChunk[]>;

  /**
   * Get the type of loader (for logging/debugging)
   */
  getSourceType(): string;
}

/**
 * Query result with context and answer
 */
export interface QueryResult {
  answer: string;
  sources: DocumentMetadata[];
  relevantChunks: DocumentChunk[];
}

/**
 * Configuration for the RAG system
 */
export interface RAGConfig {
  embeddingModel: string;
  llmModel: string;
  topK: number; // Number of chunks to retrieve
  temperature: number; // LLM temperature
}
