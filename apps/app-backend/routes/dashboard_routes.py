"""Dashboard routes (authenticated via Bearer token)."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, status

from controllers.dashboard_controller import (
    delete_dashboard_memory,
    get_dashboard_overview,
)
from models import DashboardOverviewResponse
from security import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/overview", response_model=DashboardOverviewResponse)
def overview(
    user: Annotated[dict[str, str], Depends(get_current_user)],
) -> DashboardOverviewResponse:
    return get_dashboard_overview(user["id"])


@router.delete("/memories/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_memory(
    memory_id: str,
    user: Annotated[dict[str, str], Depends(get_current_user)],
) -> None:
    delete_dashboard_memory(user["id"], memory_id)
