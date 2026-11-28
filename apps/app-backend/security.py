"""Password hashing, bearer token signing, API key helpers, and auth dependency."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
from typing import Annotated

from fastapi import Header, HTTPException, status

from config import settings


def hash_password(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 with a random 16-byte salt."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000
    ).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored salt$digest hash."""
    try:
        salt, expected_digest = stored_hash.split("$", 1)
    except ValueError:
        return False

    actual_digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000
    ).hex()
    return hmac.compare_digest(actual_digest, expected_digest)


def create_access_token(user_id: str, email: str) -> str:
    """Create a compact HMAC-SHA256 signed bearer token."""
    payload = {
        "sub": user_id,
        "email": email,
        "exp": int(time.time()) + settings.token_ttl_seconds,
    }
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    body = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    sig = hmac.new(
        settings.auth_secret.encode("utf-8"), body.encode("ascii"), hashlib.sha256
    ).hexdigest()
    return f"{body}.{sig}"


def verify_access_token(token: str) -> dict[str, str | int] | None:
    """Validate signature and expiration of a bearer token."""
    try:
        body, sig = token.split(".", 1)
    except ValueError:
        return None

    expected_sig = hmac.new(
        settings.auth_secret.encode("utf-8"), body.encode("ascii"), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        return None

    padding = "=" * (-len(body) % 4)
    try:
        payload = json.loads(base64.urlsafe_b64decode(body + padding))
    except (ValueError, json.JSONDecodeError):
        return None

    if int(payload.get("exp", 0)) < int(time.time()):
        return None
    return payload


def generate_api_key() -> tuple[str, str, str]:
    """Generate a new SDK API key: (plaintext_key, key_prefix, sha256_hash)."""
    token = secrets.token_urlsafe(32)
    plaintext = f"zc_live_{token}"
    prefix = plaintext[:15]
    key_hash = hash_api_key(plaintext)
    return plaintext, prefix, key_hash


def hash_api_key(plaintext_key: str) -> str:
    """Hash an API key with SHA-256 for indexed PostgreSQL lookup."""
    return hashlib.sha256(plaintext_key.encode("utf-8")).hexdigest()


def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
) -> dict[str, str]:
    """FastAPI dependency that authenticates Authorization: Bearer <token>."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
        )
    token = authorization.removeprefix("Bearer ").strip()
    payload = verify_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )
    return {"id": str(payload["sub"]), "email": str(payload.get("email", ""))}


def get_api_key_owner(
    x_api_key: Annotated[str | None, Header(alias="X-API-Key")] = None,
) -> str:
    """FastAPI dependency that authenticates X-API-Key and returns the owner user ID."""
    from controllers.keys_controller import verify_sdk_api_key

    verified = verify_sdk_api_key(x_api_key)
    return verified.user_id
