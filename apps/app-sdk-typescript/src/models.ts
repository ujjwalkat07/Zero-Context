/**
 * Core data models and option types for the Zero-Context SDK.
 */

export interface ChatMessage {
  role: string;
  content: string;
}

export type AddContent = string | readonly string[] | readonly ChatMessage[];

export interface MemoryItem {
  readonly id: string;
  readonly text: string;
  readonly vector: readonly number[];
  readonly userId: string | null;
  readonly sessionId: string | null;
  readonly metadata: Record<string, unknown>;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SearchResult {
  readonly memory: MemoryItem;
  readonly score: number;
}

export interface MemoryConfig {
  /** Embedding vector dimension (default: 768). */
  dimension?: number;
  /** Minimum cosine similarity score for search() (default: 0.0). */
  similarityThreshold?: number;
  /** Default maximum results returned by search() (default: 5). */
  defaultTopK?: number;
  /** Maximum context character budget (default: 1500). */
  maxContextChars?: number;
  /** Whether memories are automatically persisted (default: true). */
  autoSave?: boolean;
}

export interface ResolvedMemoryConfig {
  readonly dimension: number;
  readonly similarityThreshold: number;
  readonly defaultTopK: number;
  readonly maxContextChars: number;
  readonly autoSave: boolean;
}

export interface ZeroContextOptions {
  /** Zero-Context API key (`zc_live_...`). Falls back to `ZERO_CONTEXT_API_KEY`. */
  apiKey?: string;
  /** Default search and memory configuration options. */
  config?: MemoryConfig;
  /** Request timeout in milliseconds (default: 30000). */
  timeout?: number;
  /** Optional custom fetch implementation (useful for testing or custom runtimes). */
  fetch?: typeof globalThis.fetch;
}

export interface AddMemoryOptions {
  userId?: string | null;
  sessionId?: string | null;
  metadata?: Record<string, unknown>;
}

export interface SearchMemoryOptions {
  userId?: string | null;
  sessionId?: string | null;
  limit?: number;
  threshold?: number;
  metadataFilter?: Record<string, unknown> | null;
}

export interface UpdateMemoryOptions {
  metadata?: Record<string, unknown>;
}

export function resolveMemoryConfig(config?: MemoryConfig): ResolvedMemoryConfig {
  return {
    dimension: config?.dimension ?? 768,
    similarityThreshold: config?.similarityThreshold ?? 0.0,
    defaultTopK: config?.defaultTopK ?? 5,
    maxContextChars: config?.maxContextChars ?? 1500,
    autoSave: config?.autoSave ?? true,
  };
}
