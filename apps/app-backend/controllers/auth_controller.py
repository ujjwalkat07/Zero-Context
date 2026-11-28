"""Authentication business logic."""

from __future__ import annotations

import uuid

from fastapi import HTTPException, status

from database import get_db
from models import AuthRequest, TokenResponse
from security import create_access_token, hash_password, verify_password


def register_user(body: AuthRequest) -> TokenResponse:
    """Create a new user account and return an access token."""
    email = body.email.lower()
    user_id = str(uuid.uuid4())
    pw_hash = hash_password(body.password)

    with get_db() as conn:
        existing = conn.execute(
            "SELECT id FROM api_users WHERE email = %s", (email,)
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        conn.execute(
            "INSERT INTO api_users (id, email, password_hash) VALUES (%s, %s, %s)",
            (user_id, email, pw_hash),
        )
        conn.commit()

    token = create_access_token(user_id, email)
    return TokenResponse(access_token=token, user_id=user_id, email=email)


def login_user(body: AuthRequest) -> TokenResponse:
    """Verify user credentials and return an access token."""
    email = body.email.lower()
    with get_db() as conn:
        user = conn.execute(
            "SELECT id, email, password_hash FROM api_users WHERE email = %s",
            (email,),
        ).fetchone()

    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user["id"], user["email"])
    return TokenResponse(access_token=token, user_id=user["id"], email=user["email"])
