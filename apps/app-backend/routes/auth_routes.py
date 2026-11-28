"""Authentication routes."""

from __future__ import annotations

from fastapi import APIRouter, status

from controllers.auth_controller import login_user, register_user
from models import AuthRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(body: AuthRequest) -> TokenResponse:
    return register_user(body)


@router.post("/login", response_model=TokenResponse)
def login(body: AuthRequest) -> TokenResponse:
    return login_user(body)
