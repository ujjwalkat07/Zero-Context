# Zero-Context API

Simple, layered FastAPI + PostgreSQL backend for user accounts and Zero-Context SDK API key management.

## Architecture

```text
apps/app-backend/
├── main.py                     # FastAPI entrypoint, lifespan, CORS, router mounting
├── config.py                   # Environment settings (DATABASE_URL, AUTH_SECRET)
├── database.py                 # PostgreSQL connection pool & SQL schema setup
├── security.py                 # Password hashing, bearer tokens, API key helpers & auth dependency
├── models/
│   └── schemas.py              # Pydantic request & response models
├── controllers/
│   ├── auth_controller.py      # Register & login logic
│   └── keys_controller.py      # API key creation, listing, revocation, and verification
├── routes/
│   ├── auth_routes.py          # /auth/* endpoints
│   └── keys_routes.py          # /keys/* and /v1/keys/verify endpoints
└── tests/
    └── test_api.py             # Unit & route tests
```

## Quickstart

```bash
cd apps/app-backend
cp .env.example .env
uv sync
uv run uvicorn main:app --reload --port 8000
```

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Sign in and get a bearer token |
| `POST` | `/keys` | Generate a `zc_live_...` API key |
| `GET` | `/keys` | List your API keys |
| `DELETE` | `/keys/{key_id}` | Revoke an API key |
| `POST` | `/v1/keys/verify` | Verify an SDK API key (`X-API-Key` header) |
