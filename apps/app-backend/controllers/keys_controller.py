"""API key management business logic."""

from __future__ import annotations

import uuid

from fastapi import HTTPException, status

from database import get_db
from models import (
    CreateKeyRequest,
    CreateKeyResponse,
    KeySummary,
    VerifyKeyResponse,
)
from security import generate_api_key, hash_api_key


def create_user_key(user_id: str, body: CreateKeyRequest) -> CreateKeyResponse:
    """Generate and persist a new SDK API key for the given user."""
    key_id = str(uuid.uuid4())
    plaintext, prefix, key_hash = generate_api_key()

    with get_db() as conn:
        row = conn.execute(
            """
            INSERT INTO api_keys (id, user_id, name, key_prefix, key_hash)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, name, key_prefix, created_at
            """,
            (key_id, user_id, body.name, prefix, key_hash),
        ).fetchone()
        conn.commit()

    return CreateKeyResponse(
        id=row["id"],
        name=row["name"],
        key_prefix=row["key_prefix"],
        api_key=plaintext,
        created_at=row["created_at"],
    )


def list_user_keys(user_id: str) -> list[KeySummary]:
    """List all API keys belonging to a user."""
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, name, key_prefix, revoked, last_used_at, created_at
            FROM api_keys
            WHERE user_id = %s
            ORDER BY created_at DESC
            """,
            (user_id,),
        ).fetchall()
    return [KeySummary(**row) for row in rows]


def revoke_user_key(user_id: str, key_id: str) -> None:
    """Revoke an existing API key owned by the user."""
    with get_db() as conn:
        row = conn.execute(
            """
            UPDATE api_keys
            SET revoked = TRUE
            WHERE id = %s AND user_id = %s
            RETURNING id
            """,
            (key_id, user_id),
        ).fetchone()
        conn.commit()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="API key not found.",
        )


def verify_sdk_api_key(x_api_key: str | None) -> VerifyKeyResponse:
    """Validate an SDK API key (`zc_live_...`) and record last_used_at."""
    if not x_api_key or not x_api_key.startswith("zc_live_"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or malformed X-API-Key header.",
        )

    key_hash = hash_api_key(x_api_key)
    with get_db() as conn:
        row = conn.execute(
            """
            UPDATE api_keys
            SET last_used_at = NOW()
            WHERE key_hash = %s AND revoked = FALSE
            RETURNING id, user_id, name
            """,
            (key_hash,),
        ).fetchone()
        conn.commit()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or revoked API key.",
        )

    return VerifyKeyResponse(
        valid=True,
        user_id=row["user_id"],
        key_id=row["id"],
        key_name=row["name"],
    )
