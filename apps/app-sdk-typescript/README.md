# Zero-Context

A lightweight TypeScript & JavaScript SDK for persistent, semantic AI agent memory powered by Google Gemini embeddings and PostgreSQL `pgvector`.

Zero runtime dependencies — works in Node.js 18+, Next.js, Edge runtimes, Bun, Deno, and browsers.

## Installation

```bash
npm install zero-context
```

Or with `pnpm` / `bun` / `yarn`:

```bash
pnpm add zero-context
bun add zero-context
```

## Authentication

`ZeroContext` authenticates using an API key (`zc_live_...`). Pass it directly or set the `ZERO_CONTEXT_API_KEY` environment variable:

```bash
export ZERO_CONTEXT_API_KEY="zc_live_your_api_key"
```

## Quickstart

```ts
import { ZeroContext } from "zero-context";

const mem = new ZeroContext({
  apiKey: "zc_live_your_api_key",
  config: { defaultTopK: 5, similarityThreshold: 0.0 },
});

// 1. Add memories
const ids = await mem.add(
  [
    "User prefers TypeScript and Next.js.",
    { role: "user", content: "I live in San Francisco." },
  ],
  {
    userId: "user_alice",
    sessionId: "session_01",
  }
);

// 2. Search memories
const results = await mem.search("What stack does the user prefer?", {
  userId: "user_alice",
});
for (const match of results) {
  console.log(match.memory.text, match.score);
}

// 3. Update a memory
const updated = await mem.update(
  ids[0]!,
  "User prefers TypeScript, Next.js, and Go."
);

// 4. Delete a memory
await mem.delete(ids[1]!);
```

## API Reference

### `new ZeroContext(options?)`

Creates an SDK client instance.

- `options.apiKey` (`string`): Your `zc_live_...` API key. Falls back to `process.env.ZERO_CONTEXT_API_KEY`.
- `options.config` (`MemoryConfig`): Optional default search/configuration settings.
- `options.timeout` (`number`): HTTP request timeout in milliseconds (default `30000`).
- `options.fetch` (`typeof fetch`): Optional custom `fetch` implementation.

### `mem.add(content, options?) => Promise<string[]>`

Ingests text, an array of strings, or chat message objects (`{ role, content }`) and returns the list of created memory IDs.

- `options.userId`: Scope memories to a user.
- `options.sessionId`: Scope memories to a session.
- `options.metadata`: Optional JSON metadata object.

### `mem.search(query, options?) => Promise<SearchResult[]>`

Runs semantic nearest-neighbor search and returns ranked `SearchResult` items (`{ memory, score }`).

- `options.userId`: Filter by user ID.
- `options.sessionId`: Filter by session ID.
- `options.limit`: Max number of results (defaults to `config.defaultTopK`).
- `options.threshold`: Minimum cosine similarity score (defaults to `config.similarityThreshold`).
- `options.metadataFilter`: JSON metadata containment filter.

### `mem.update(memoryId, text, options?) => Promise<MemoryItem>`

Updates an existing memory's text (re-embedding it automatically) and optionally replaces its metadata.

### `mem.delete(memoryId) => Promise<boolean>`

Deletes a memory by ID. Returns `true` if deleted, or `false` if the record was not found.

## Configuration (`MemoryConfig`)

| Field | Default | Description |
| --- | --- | --- |
| `defaultTopK` | `5` | Default maximum results returned by `search()` |
| `similarityThreshold` | `0.0` | Minimum cosine similarity score for `search()` |
| `dimension` | `768` | Embedding vector dimension |
| `maxContextChars` | `1500` | Maximum context character budget |
| `autoSave` | `true` | Auto-save preference flag |

## Error Handling

All SDK errors extend `ZeroContextError`:

- `ZeroContextError`: Missing API key or invalid client configuration.
- `MemoryNotFoundError`: Raised on `404` when updating a non-existent memory ID.
- `StorageError`: Raised on backend API errors (`4xx`/`5xx`) or network failures; exposes `.statusCode`.

## License

MIT
