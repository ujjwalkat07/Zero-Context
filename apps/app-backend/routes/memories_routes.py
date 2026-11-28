"""Memory routes (add, search, update, delete) authenticated via X-API-Key."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, status

from controllers.memories_controller import (
    add_memories,
    delete_memory,
    search_memories,
    update_memory,
)
from models import (
    AddMemoryRequest,
    AddMemoryResponse,
    MemoryItemResponse,
    SearchMemoryRequest,
    SearchResultResponse,
    UpdateMemoryRequest,
)
from security import get_api_key_owner

router = APIRouter(prefix="/v1/memories", tags=["memories"])


@router.post("", response_model=AddMemoryResponse, status_code=status.HTTP_201_CREATED)
def add(
    body: AddMemoryRequest,
    owner_id: Annotated[str, Depends(get_api_key_owner)],
) -> AddMemoryResponse:
    return add_memories(owner_id, body)


@router.post("/search", response_model=list[SearchResultResponse])
def search(
    body: SearchMemoryRequest,
    owner_id: Annotated[str, Depends(get_api_key_owner)],
) -> list[SearchResultResponse]:
    return search_memories(owner_id, body)


@router.put("/{memory_id}", response_model=MemoryItemResponse)
def update_one(
    memory_id: str,
    body: UpdateMemoryRequest,
    owner_id: Annotated[str, Depends(get_api_key_owner)],
) -> MemoryItemResponse:
    return update_memory(owner_id, memory_id, body)


@router.delete("/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_one(
    memory_id: str,
    owner_id: Annotated[str, Depends(get_api_key_owner)],
) -> None:
    delete_memory(owner_id, memory_id)
