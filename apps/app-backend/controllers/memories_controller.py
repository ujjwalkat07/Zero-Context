"""Memory add, search, update, and delete business logic."""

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
    MemoryItemResponse,
    SearchMemoryRequest,
    SearchResultResponse,
    UpdateMemoryRequest,
)


def _split_into_facts(text: str) -> list[str]:
    stripped = text.strip()
    if not stripped:
        return []
    sentences = re.split(r"(?<=[.!?\n])\s+", stripped)
    facts = [s.strip() for s in sentences if len(s.strip()) > 3]
    return facts if facts else [stripped]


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
                    (id, owner_id, text, embedding, user_id, session_id, metadata, updated_at)
                VALUES (%s, %s, %s, %s::vector, %s, %s, %s::jsonb, NOW())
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
