"""API key management and verification routes."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Header, status

from controllers.keys_controller import (
    create_user_key,
    list_user_keys,
    revoke_user_key,
    verify_sdk_api_key,
)
from models import (
    CreateKeyRequest,
    CreateKeyResponse,
    KeySummary,
    VerifyKeyResponse,
)
from security import get_current_user

router = APIRouter(tags=["keys"])


@router.post(
    "/keys",
    response_model=CreateKeyResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_key(
    body: CreateKeyRequest,
    user: Annotated[dict[str, str], Depends(get_current_user)],
) -> CreateKeyResponse:
    return create_user_key(user["id"], body)


@router.get("/keys", response_model=list[KeySummary])
def list_keys(
    user: Annotated[dict[str, str], Depends(get_current_user)],
) -> list[KeySummary]:
    return list_user_keys(user["id"])


@router.delete("/keys/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_key(
    key_id: str,
    user: Annotated[dict[str, str], Depends(get_current_user)],
) -> None:
    revoke_user_key(user["id"], key_id)


@router.post("/v1/keys/verify", response_model=VerifyKeyResponse)
def verify_key(
    x_api_key: Annotated[str | None, Header(alias="X-API-Key")] = None,
) -> VerifyKeyResponse:
    """Verify an SDK API key (`zc_live_...`) via the `X-API-Key` header."""
    return verify_sdk_api_key(x_api_key)
