# Zero-Context

Zero-Context is an open, persistent memory platform for AI agents. It lets applications store conversational information, semantically search memories, and retrieve relevant context across users and sessions.

The project combines a Python SDK, a FastAPI backend, PostgreSQL with vector search, and a web application for account and API key management.

**Live application:** https://0context.vercel.app  
**Architecture Deep Dive:** [The Engineering Behind Zero Context](https://ujjwalkatiyar.in/blog/the-engineering-behind-zero-context) by [Ujjwal Katiyar](https://ujjwalkatiyar.in)

## Key Features

- **Persistent agent memory** — Store text and chat messages with optional user, session, and metadata identifiers.
- **Semantic search** — Find memories using Google Gemini embeddings and PostgreSQL `pgvector` similarity search.
- **Python SDK** — Add, search, update, and delete memories through a simple typed Python interface.
- **API key management** — Register, sign in, create, list, and revoke SDK API keys.
- **Configurable retrieval** — Control result count, similarity threshold, embedding dimensions, and context budgets.
- **Monorepo architecture** — Shared development tooling for backend, SDK, web, and documentation packages.

## Components

| Component | Description |
| --- | --- |
| [`apps/app-sdk`](apps/app-sdk) | Lightweight Python SDK for adding and retrieving persistent semantic memories |
| [`apps/app-backend`](apps/app-backend) | FastAPI service for authentication, API keys, memory storage, embeddings, and search |
| [`apps/web`](apps/web) | Web interface for the Zero-Context platform |
| [`apps/docs`](apps/docs) | Project documentation website |

## How It Works

1. A client sends text or chat messages through the Python SDK.
2. The backend generates embeddings with Google Gemini.
3. Memories and vectors are stored in PostgreSQL.
4. Semantic queries are matched against existing memories using `pgvector`.
5. Ranked results are returned to the application as structured memory items.

## Getting Started

### Python SDK

Install the SDK from the source package:

```bash
cd apps/app-sdk
uv sync
```

Set an API key and create a memory client:

```bash
export ZERO_CONTEXT_API_KEY="zc_live_your_api_key"
```

```python
from zero_context import MemoryConfig, ZeroContext

with ZeroContext(
    api_key="zc_live_your_api_key",
    config=MemoryConfig(default_top_k=5, similarity_threshold=0.0),
) as memory:
    memory.add(
        ["User prefers Python and FastAPI."],
        user_id="user_alice",
        session_id="session_01",
    )

    matches = memory.search(
        query="What programming stack does the user prefer?",
        user_id="user_alice",
    )

    for match in matches:
        print(match.memory.text, match.score)
```

### Backend API

```bash
cd apps/app-backend
cp .env.example .env
uv sync
uv run uvicorn main:app --reload --port 8000
```

The backend requires PostgreSQL with `pgvector` support and the environment variables documented in [`apps/app-backend/README.md`](apps/app-backend/README.md).

## Development

This repository uses npm workspaces and Turborepo.

```bash
npm install
npm run dev
```

Available workspace commands:

```bash
npm run build
npm run lint
npm run format
npm run check-types
```

Run a task for a single package with Turborepo filtering:

```bash
npx turbo dev --filter=web
npx turbo build --filter=docs
```

## Technology

- Python 3.10+
- FastAPI
- PostgreSQL and `pgvector`
- Google Gemini embeddings
- Pydantic
- Python SDK packaged with Hatch
- TypeScript and Next.js
- Turborepo and npm workspaces

## License

MIT
