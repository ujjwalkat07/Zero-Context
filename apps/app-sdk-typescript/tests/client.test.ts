import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

import {
  BACKEND_URL,
  MemoryNotFoundError,
  StorageError,
  ZeroContext,
  ZeroContextError,
  type ZeroContextOptions,
} from "../dist/esm/index.js";

test("requires API key when neither option nor env var is set", () => {
  const previous = process.env.ZERO_CONTEXT_API_KEY;
  delete process.env.ZERO_CONTEXT_API_KEY;
  try {
    assert.throws(() => new ZeroContext(), ZeroContextError);
  } finally {
    if (previous !== undefined) {
      process.env.ZERO_CONTEXT_API_KEY = previous;
    }
  }
});

test("reads ZERO_CONTEXT_API_KEY from environment automatically", () => {
  const previous = process.env.ZERO_CONTEXT_API_KEY;
  process.env.ZERO_CONTEXT_API_KEY = "zc_live_env_key";
  try {
    const client = new ZeroContext();
    assert.equal(client.config.defaultTopK, 5);
    assert.equal(client.config.dimension, 768);
  } finally {
    if (previous === undefined) {
      delete process.env.ZERO_CONTEXT_API_KEY;
    } else {
      process.env.ZERO_CONTEXT_API_KEY = previous;
    }
  }
});

test("disallows baseUrl and connectionString options", () => {
  assert.throws(
    () =>
      new ZeroContext({
        apiKey: "zc_live_test",
        connectionString: "postgresql://localhost/db",
      } as unknown as ZeroContextOptions),
    ZeroContextError
  );
  assert.throws(
    () =>
      new ZeroContext({
        apiKey: "zc_live_test",
        baseUrl: "http://evil.example.com",
      } as unknown as ZeroContextOptions),
    ZeroContextError
  );
});

test("exposes only the four core memory operations", () => {
  for (const removed of ["compileContext", "get", "getAll", "clear"]) {
    assert.equal(
      removed in ZeroContext.prototype,
      false,
      `Expected ${removed} not to exist on ZeroContext`
    );
  }
});

test("supports add, search, update, and delete end-to-end", async () => {
  const seenRequests: Array<{ method: string; url: string; apiKey: string | null }> = [];

  const mockFetch: typeof globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.toString();
    const method = init?.method ?? "GET";
    const headers = new Headers(init?.headers);
    seenRequests.push({ method, url, apiKey: headers.get("X-API-Key") });

    if (method === "POST" && url === `${BACKEND_URL}/v1/memories`) {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      assert.deepEqual(body.content, ["User loves TypeScript.", "User uses FastAPI."]);
      assert.equal(body.user_id, "u1");
      return new Response(JSON.stringify({ ids: ["mem-1", "mem-2"] }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (method === "POST" && url === `${BACKEND_URL}/v1/memories/search`) {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      assert.equal(body.limit, 3);
      assert.equal(body.user_id, "u1");
      return new Response(
        JSON.stringify([
          {
            memory: {
              id: "mem-1",
              text: "User loves TypeScript.",
              user_id: "u1",
              session_id: null,
              metadata: { source: "chat" },
              created_at: "2026-11-28T00:00:00Z",
              updated_at: "2026-11-28T00:00:00Z",
            },
            score: 0.92,
          },
        ]),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (method === "PUT" && url === `${BACKEND_URL}/v1/memories/mem-1`) {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      assert.equal(body.text, "User loves TypeScript and Go.");
      return new Response(
        JSON.stringify({
          id: "mem-1",
          text: body.text,
          user_id: "u1",
          session_id: null,
          metadata: {},
          created_at: "2026-11-28T00:00:00Z",
          updated_at: "2026-11-28T00:01:00Z",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (method === "DELETE" && url === `${BACKEND_URL}/v1/memories/mem-1`) {
      return new Response(null, { status: 204 });
    }

    return new Response(JSON.stringify({ detail: "Not found" }), { status: 404 });
  };

  const mem = new ZeroContext({
    apiKey: "zc_live_abc123",
    config: { defaultTopK: 3 },
    fetch: mockFetch,
  });

  const ids = await mem.add(["User loves TypeScript.", "User uses FastAPI."], {
    userId: "u1",
  });
  assert.deepEqual(ids, ["mem-1", "mem-2"]);

  const results = await mem.search("TypeScript", { userId: "u1" });
  assert.equal(results.length, 1);
  assert.equal(results[0]?.memory.text, "User loves TypeScript.");
  assert.equal(results[0]?.memory.userId, "u1");
  assert.equal(results[0]?.score, 0.92);

  const updated = await mem.update("mem-1", "User loves TypeScript and Go.");
  assert.equal(updated.text, "User loves TypeScript and Go.");

  const deleted = await mem.delete("mem-1");
  assert.equal(deleted, true);

  assert.equal(seenRequests.length, 4);
  assert.ok(seenRequests.every((r) => r.apiKey === "zc_live_abc123"));
});

test("maps HTTP 404 and 5xx errors appropriately", async () => {
  const errorFetch: typeof globalThis.fetch = async (_input, init) => {
    if (init?.method === "PUT" || init?.method === "DELETE") {
      return new Response(JSON.stringify({ detail: "Memory not found." }), {
        status: 404,
      });
    }
    return new Response(JSON.stringify({ detail: "Internal error" }), {
      status: 500,
    });
  };

  const mem = new ZeroContext({
    apiKey: "zc_live_abc123",
    fetch: errorFetch,
  });

  await assert.rejects(
    () => mem.update("missing-id", "New text"),
    MemoryNotFoundError
  );

  const deleted = await mem.delete("missing-id");
  assert.equal(deleted, false);

  await assert.rejects(
    () => mem.add("Test fact"),
    (err: unknown) => err instanceof StorageError && err.statusCode === 500
  );
});

test("CommonJS bundle loads and works", () => {
  const require = createRequire(import.meta.url);
  const cjs = require("../dist/cjs/index.js") as {
    ZeroContext: typeof ZeroContext;
  };
  const client = new cjs.ZeroContext({ apiKey: "zc_live_cjs_test" });
  assert.equal(client.config.defaultTopK, 5);
});
