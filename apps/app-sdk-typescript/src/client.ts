import {
  MemoryNotFoundError,
  StorageError,
  ZeroContextError,
} from "./exceptions.js";
import {
  resolveMemoryConfig,
  type AddContent,
  type AddMemoryOptions,
  type MemoryItem,
  type ResolvedMemoryConfig,
  type SearchMemoryOptions,
  type SearchResult,
  type UpdateMemoryOptions,
  type ZeroContextOptions,
} from "./models.js";

export const BACKEND_URL = "https://zero-context-ecru.vercel.app";

const DISALLOWED_OPTION_KEYS = [
  "baseUrl",
  "base_url",
  "connectionString",
  "connection_string",
] as const;

interface RawMemoryItem {
  id: unknown;
  text: unknown;
  user_id?: unknown;
  session_id?: unknown;
  metadata?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
}

interface RawSearchResult {
  memory: RawMemoryItem;
  score: unknown;
}

function readEnvApiKey(): string {
  if (typeof process !== "undefined" && process.env) {
    return process.env.ZERO_CONTEXT_API_KEY ?? "";
  }
  return "";
}

function toMemoryItem(data: RawMemoryItem): MemoryItem {
  const rawMeta =
    data.metadata && typeof data.metadata === "object" && !Array.isArray(data.metadata)
      ? (data.metadata as Record<string, unknown>)
      : {};

  return {
    id: String(data.id),
    text: String(data.text),
    vector: [],
    userId: data.user_id != null ? String(data.user_id) : null,
    sessionId: data.session_id != null ? String(data.session_id) : null,
    metadata: { ...rawMeta },
    createdAt: data.created_at != null ? String(data.created_at) : "",
    updatedAt: data.updated_at != null ? String(data.updated_at) : "",
  };
}

/**
 * Client SDK for the Zero-Context memory engine.
 *
 * Exposes the four core memory operations against the Zero-Context backend:
 * - `add()`
 * - `search()`
 * - `update()`
 * - `delete()`
 */
export class ZeroContext {
  readonly config: ResolvedMemoryConfig;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof globalThis.fetch;

  constructor(options: ZeroContextOptions = {}) {
    for (const key of DISALLOWED_OPTION_KEYS) {
      if (key in options && (options as Record<string, unknown>)[key] !== undefined) {
        throw new ZeroContextError(
          `Unsupported option "${key}". ZeroContext authenticates via apiKey only.`
        );
      }
    }

    const effectiveKey = options.apiKey?.trim() || readEnvApiKey().trim();
    if (!effectiveKey) {
      throw new ZeroContextError(
        "Zero-Context API key is required. Pass apiKey or set ZERO_CONTEXT_API_KEY."
      );
    }

    const timeoutMs = options.timeout ?? 30_000;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new ZeroContextError("timeout must be a positive number of milliseconds.");
    }

    const fetchFn = options.fetch ?? globalThis.fetch;
    if (typeof fetchFn !== "function") {
      throw new ZeroContextError(
        "Fetch API is not available in this runtime. Pass a custom fetch implementation."
      );
    }

    this.apiKey = effectiveKey;
    this.config = resolveMemoryConfig(options.config);
    this.timeoutMs = timeoutMs;
    this.fetchFn = fetchFn;
  }

  private async request<T>(
    path: string,
    init: RequestInit & { allowNotFound?: boolean } = {}
  ): Promise<{ status: number; data: T | undefined }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    const headers = new Headers(init.headers);
    headers.set("X-API-Key", this.apiKey);
    if (init.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    let response: Response;
    try {
      response = await this.fetchFn(`${BACKEND_URL}${path}`, {
        method: init.method,
        body: init.body,
        headers,
        signal: controller.signal,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new StorageError(`Backend request failed: ${reason}`);
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 404) {
      if (init.allowNotFound) {
        return { status: 404, data: undefined };
      }
      throw new MemoryNotFoundError("Memory record not found.");
    }

    if (!response.ok) {
      let detail = "";
      const rawText = await response.text().catch(() => "");
      if (rawText) {
        try {
          const parsed = JSON.parse(rawText) as { detail?: unknown };
          detail =
            typeof parsed.detail === "string"
              ? parsed.detail
              : JSON.stringify(parsed.detail ?? rawText);
        } catch {
          detail = rawText;
        }
      }
      throw new StorageError(
        `Backend API error (${response.status}): ${detail || response.statusText}`,
        response.status
      );
    }

    if (response.status === 204) {
      return { status: 204, data: undefined };
    }

    const data = (await response.json()) as T;
    return { status: response.status, data };
  }

  /**
   * Add memory facts, text, or chat messages.
   */
  async add(content: AddContent, options: AddMemoryOptions = {}): Promise<string[]> {
    const payload = typeof content === "string" ? content : [...content];

    const { data } = await this.request<{ ids?: unknown[] }>("/v1/memories", {
      method: "POST",
      body: JSON.stringify({
        content: payload,
        user_id: options.userId ?? null,
        session_id: options.sessionId ?? null,
        metadata: options.metadata ?? {},
      }),
    });

    return Array.isArray(data?.ids) ? data.ids.map((id) => String(id)) : [];
  }

  /**
   * Search relevant memories by semantic similarity.
   */
  async search(
    query: string,
    options: SearchMemoryOptions = {}
  ): Promise<SearchResult[]> {
    if (!query || !query.trim()) {
      throw new ZeroContextError("query must be a non-empty string.");
    }

    const { data } = await this.request<RawSearchResult[]>("/v1/memories/search", {
      method: "POST",
      body: JSON.stringify({
        query,
        user_id: options.userId ?? null,
        session_id: options.sessionId ?? null,
        limit: options.limit ?? this.config.defaultTopK,
        threshold: options.threshold ?? this.config.similarityThreshold,
        metadata_filter: options.metadataFilter ?? null,
      }),
    });

    if (!Array.isArray(data)) {
      return [];
    }

    return data.map((item) => ({
      memory: toMemoryItem(item.memory),
      score: Number(item.score),
    }));
  }

  /**
   * Update an existing memory's text and optional metadata.
   */
  async update(
    memoryId: string,
    text: string,
    options: UpdateMemoryOptions = {}
  ): Promise<MemoryItem> {
    if (!memoryId || !memoryId.trim()) {
      throw new ZeroContextError("memoryId must be a non-empty string.");
    }
    if (!text || !text.trim()) {
      throw new ZeroContextError("text must be a non-empty string.");
    }

    const payload: Record<string, unknown> = { text };
    if (options.metadata !== undefined) {
      payload.metadata = options.metadata;
    }

    const { data } = await this.request<RawMemoryItem>(
      `/v1/memories/${encodeURIComponent(memoryId)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );

    if (!data) {
      throw new StorageError("Backend API returned an empty response for update.");
    }

    return toMemoryItem(data);
  }

  /**
   * Delete a memory by ID. Returns true if deleted, or false if not found.
   */
  async delete(memoryId: string): Promise<boolean> {
    if (!memoryId || !memoryId.trim()) {
      throw new ZeroContextError("memoryId must be a non-empty string.");
    }

    const { status } = await this.request<void>(
      `/v1/memories/${encodeURIComponent(memoryId)}`,
      {
        method: "DELETE",
        allowNotFound: true,
      }
    );

    return status !== 404;
  }
}
