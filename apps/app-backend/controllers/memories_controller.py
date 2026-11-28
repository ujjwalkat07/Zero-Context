"""Memory CRUD, PGvector semantic search, and context compilation business logic."""

from __future__ import annotations

import json
import re
import uuid
from typing import Any

from fastapi import HTTPException, status

from database import get_db
from embeddings import embed_texts
from models import (
    AddMemoryRequest,
    AddMemoryResponse,
    ClearMemoryResponse,
    CompileContextRequest,
    CompileContextResponse,
    MemoryItemResponse,
    SearchMemoryRequest,
    SearchResultResponse,
    UpdateMemoryRequest,
)


def _split_into_facts(text: str) -> list[str]:
    sentences = re.split(r"(?<=[.!?\n])\s+", text.strip())
    facts = [s.strip() for s in sentences if len(s.strip()) > 3]
    return facts if facts else [text.strip()]


def _format_vector(vec: list[float]) -> str:
    return "[" + ",".join(f"{x:.8f}" for x in vec) + "]"


def _row_to_memory(row: dict[str, Any]) -> MemoryItemResponse:
    return MemoryItemResponse(
        id=row["id"],
        text=row["text"],
        user_id=row["user_id"],
        session_id=row["session_id"],
        metadata=row["metadata"] or {},
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def add_memories(owner_id: str, body: AddMemoryRequest) -> AddMemoryResponse:
    """Embed and store facts or chat messages in PostgreSQL pgvector."""
    raw_texts: list[str] = []
    content = body.content

    if isinstance(content, str):
        raw_texts.extend(_split_into_facts(content))
    else:
        for item in content:
            if isinstance(item, str):
                raw_texts.extend(_split_into_facts(item))
            elif isinstance(item, dict) and "content" in item:
                role = item.get("role", "message")
                raw_texts.extend(_split_into_facts(f"[{role}]: {item['content']}"))

    if not raw_texts:
        return AddMemoryResponse(ids=[])

    vectors = embed_texts(raw_texts)
    meta_json = json.dumps(body.metadata)
    created_ids: list[str] = []

    with get_db() as conn:
        for text, vec in zip(raw_texts, vectors, strict=False):
            memory_id = str(uuid.uuid4())
            conn.execute(
                """
                INSERT INTO zero_context_memories
                    (id, owner_id, text, embedding, user_id, session_id, metadata)
                VALUES (%s, %s, %s, %s::vector, %s, %s, %s::jsonb)
                """,
                (
                    memory_id,
                    owner_id,
                    text,
                    _format_vector(vec),
                    body.user_id,
                    body.session_id,
                    meta_json,
                ),
            )
            created_ids.append(memory_id)
        conn.commit()

    return AddMemoryResponse(ids=created_ids)


def search_memories(owner_id: str, body: SearchMemoryRequest) -> list[SearchResultResponse]:
    """Run nearest-neighbor cosine similarity search over PostgreSQL pgvector."""
    query_vec = _format_vector(embed_texts([body.query])[0])
    conditions = ["owner_id = %s"]
    params: list[Any] = [query_vec, owner_id]

    if body.user_id is not None:
        conditions.append("user_id = %s")
        params.append(body.user_id)
    if body.session_id is not None:
        conditions.append("session_id = %s")
        params.append(body.session_id)
    if body.metadata_filter:
        conditions.append("metadata @> %s::jsonb")
        params.append(json.dumps(body.metadata_filter))

    where_sql = " AND ".join(conditions)
    params.extend([query_vec, body.limit])

    with get_db() as conn:
        rows = conn.execute(
            f"""
            SELECT
                id, text, user_id, session_id, metadata, created_at, updated_at,
                1 - (embedding <=> %s::vector) AS score
            FROM zero_context_memories
            WHERE {where_sql}
            ORDER BY embedding <=> %s::vector ASC
            LIMIT %s
            """,
            tuple(params),
        ).fetchall()

    results: list[SearchResultResponse] = []
    for row in rows:
        score = float(row["score"])
        if score >= body.threshold:
            results.append(SearchResultResponse(memory=_row_to_memory(row), score=score))
    return results


def compile_memory_context(
    owner_id: str, body: CompileContextRequest
) -> CompileContextResponse:
    """Compile top-matching memories into a formatted LLM system prompt block."""
    matches = search_memories(owner_id, body)
    if not matches:
        return CompileContextResponse(context="")

    lines = [body.header]
    current_len = len(body.header) + 1

    for match in matches:
        score_pct = int(match.score * 100)
        line = f"- {match.memory.text} (relevance: {score_pct}%)"
        if current_len + len(line) + 1 > body.max_chars:
            break
        lines.append(line)
        current_len += len(line) + 1

    return CompileContextResponse(context="\n".join(lines))


def get_memory(owner_id: str, memory_id: str) -> MemoryItemResponse:
    """Fetch a single memory record by ID."""
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT id, text, user_id, session_id, metadata, created_at, updated_at
            FROM zero_context_memories
            WHERE id = %s AND owner_id = %s
            """,
            (memory_id, owner_id),
        ).fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Memory not found.",
        )
    return _row_to_memory(row)


def list_memories(
    owner_id: str,
    user_id: str | None = None,
    session_id: str | None = None,
) -> list[MemoryItemResponse]:
    """List all memories for an account, optionally filtered by user_id or session_id."""
    conditions = ["owner_id = %s"]
    params: list[Any] = [owner_id]

    if user_id is not None:
        conditions.append("user_id = %s")
        params.append(user_id)
    if session_id is not None:
        conditions.append("session_id = %s")
        params.append(session_id)

    where_sql = " AND ".join(conditions)
    with get_db() as conn:
        rows = conn.execute(
            f"""
            SELECT id, text, user_id, session_id, metadata, created_at, updated_at
            FROM zero_context_memories
            WHERE {where_sql}
            ORDER BY created_at DESC
            """,
            tuple(params),
        ).fetchall()

    return [_row_to_memory(row) for row in rows]


def update_memory(
    owner_id: str, memory_id: str, body: UpdateMemoryRequest
) -> MemoryItemResponse:
    """Update a memory record's text, re-embed it, and optionally update metadata."""
    vector = _format_vector(embed_texts([body.text])[0])

    with get_db() as conn:
        if body.metadata is not None:
            row = conn.execute(
                """
                UPDATE zero_context_memories
                SET text = %s,
                    embedding = %s::vector,
                    metadata = %s::jsonb,
                    updated_at = NOW()
                WHERE id = %s AND owner_id = %s
                RETURNING id, text, user_id, session_id, metadata, created_at, updated_at
                """,
                (body.text, vector, json.dumps(body.metadata), memory_id, owner_id),
            ).fetchone()
        else:
            row = conn.execute(
                """
                UPDATE zero_context_memories
                SET text = %s,
                    embedding = %s::vector,
                    updated_at = NOW()
                WHERE id = %s AND owner_id = %s
                RETURNING id, text, user_id, session_id, metadata, created_at, updated_at
                """,
                (body.text, vector, memory_id, owner_id),
            ).fetchone()
        conn.commit()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Memory not found.",
        )
    return _row_to_memory(row)


def delete_memory(owner_id: str, memory_id: str) -> None:
    """Delete a single memory record by ID."""
    with get_db() as conn:
        row = conn.execute(
            """
            DELETE FROM zero_context_memories
            WHERE id = %s AND owner_id = %s
            RETURNING id
            """,
            (memory_id, owner_id),
        ).fetchone()
        conn.commit()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Memory not found.",
        )


def clear_memories(
    owner_id: str,
    user_id: str | None = None,
    session_id: str | None = None,
) -> ClearMemoryResponse:
    """Clear memories for an account, optionally scoped by user_id or session_id."""
    conditions = ["owner_id = %s"]
    params: list[Any] = [owner_id]

    if user_id is not None:
        conditions.append("user_id = %s")
        params.append(user_id)
    if session_id is not None:
        conditions.append("session_id = %s")
        params.append(session_id)

    where_sql = " AND ".join(conditions)
    with get_db() as conn:
        rows = conn.execute(
            f"""
            DELETE FROM zero_context_memories
            WHERE {where_sql}
            RETURNING id
            """,
            tuple(params),
        ).fetchall()
        conn.commit()

    return ClearMemoryResponse(deleted=len(rows))
