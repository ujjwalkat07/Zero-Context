"""Pydantic request and response models."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class AuthRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: EmailStr


class CreateKeyRequest(BaseModel):
    name: str = Field(default="default", min_length=1, max_length=64)


class CreateKeyResponse(BaseModel):
    id: str
    name: str
    key_prefix: str
    api_key: str
    created_at: datetime


class KeySummary(BaseModel):
    id: str
    name: str
    key_prefix: str
    revoked: bool
    last_used_at: datetime | None
    created_at: datetime


class VerifyKeyResponse(BaseModel):
    valid: bool
    user_id: str
    key_id: str
    key_name: str


class AddMemoryRequest(BaseModel):
    content: str | list[str] | list[dict[str, str]]
    user_id: str | None = None
    session_id: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class AddMemoryResponse(BaseModel):
    ids: list[str]


class MemoryItemResponse(BaseModel):
    id: str
    text: str
    user_id: str | None = None
    session_id: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class SearchMemoryRequest(BaseModel):
    query: str = Field(min_length=1)
    user_id: str | None = None
    session_id: str | None = None
    limit: int = Field(default=5, ge=1, le=100)
    threshold: float = Field(default=0.0, ge=-1.0, le=1.0)
    metadata_filter: dict[str, Any] | None = None


class SearchResultResponse(BaseModel):
    memory: MemoryItemResponse
    score: float


class CompileContextRequest(SearchMemoryRequest):
    max_chars: int = Field(default=1500, ge=50, le=32000)
    header: str = "=== RELEVANT CONTEXT FROM MEMORY ==="


class CompileContextResponse(BaseModel):
    context: str


class ClearMemoryResponse(BaseModel):
    deleted: int


class UpdateMemoryRequest(BaseModel):
    text: str = Field(min_length=1)
    metadata: dict[str, Any] | None = None
