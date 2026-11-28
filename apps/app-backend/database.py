"""PostgreSQL connection pool and database schema initialization."""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from config import settings

SCHEMA_SQL = """
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS api_users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES api_users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    key_prefix TEXT NOT NULL,
    key_hash TEXT UNIQUE NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);

CREATE TABLE IF NOT EXISTS zero_context_memories (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES api_users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    embedding vector(768) NOT NULL,
    user_id TEXT,
    session_id TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE zero_context_memories
ADD COLUMN IF NOT EXISTS owner_id TEXT REFERENCES api_users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_memories_owner_id ON zero_context_memories(owner_id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON zero_context_memories(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_session_id ON zero_context_memories(session_id);
"""

_pool: ConnectionPool | None = None


def get_pool() -> ConnectionPool:
    """Return a lazily initialized PostgreSQL connection pool."""
    global _pool
    if _pool is None:
        _pool = ConnectionPool(
            conninfo=settings.database_url,
            min_size=1,
            max_size=10,
            kwargs={"row_factory": dict_row},
        )
    return _pool


def close_pool() -> None:
    """Close the PostgreSQL connection pool on shutdown."""
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


def init_db() -> None:
    """Create extensions, tables, and indexes if they do not exist."""
    with get_db() as conn:
        conn.execute(SCHEMA_SQL)
        conn.commit()


@contextmanager
def get_db() -> Iterator:
    """Yield a PostgreSQL connection from the pool."""
    with get_pool().connection() as conn:
        yield conn
