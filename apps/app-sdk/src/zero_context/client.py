"""ZeroContext Python SDK client."""

from __future__ import annotations

import os
from collections.abc import Sequence
from datetime import datetime
from typing import Any

import httpx

from zero_context.exceptions import MemoryNotFoundError, StorageError, ZeroContextError
from zero_context.models import MemoryConfig, MemoryItem, SearchResult


def _parse_ts(value: str | float | int | None) -> float:
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    return 0.0


def _to_memory_item(data: dict[str, Any]) -> MemoryItem:
    return MemoryItem(
        id=str(data["id"]),
        text=str(data["text"]),
        vector=[],
        user_id=data.get("user_id"),
        session_id=data.get("session_id"),
        metadata=dict(data.get("metadata") or {}),
        created_at=_parse_ts(data.get("created_at")),
        updated_at=_parse_ts(data.get("updated_at")),
    )


class ZeroContext:
    """Client SDK for the Zero-Context memory engine.

    Exposes the four core memory operations against the Zero-Context backend:
    - add()
    - search()
    - update()
    - delete()
    """

    def __init__(
        self,
        api_key: str | None = None,
        base_url: str | None = None,
        config: MemoryConfig | None = None,
        timeout: float = 30.0,
        http_client: httpx.Client | None = None,
    ) -> None:
        effective_key: str = api_key or os.getenv("ZERO_CONTEXT_API_KEY") or ""
        if not effective_key:
            raise ZeroContextError(
                "Zero-Context API key is required. Pass api_key or set ZERO_CONTEXT_API_KEY."
            )

        self.config = config or MemoryConfig()
        effective_url: str = (
            base_url or os.getenv("ZERO_CONTEXT_API_URL") or "http://localhost:8000"
        )
        self.base_url = effective_url.rstrip("/")
        self._client = http_client or httpx.Client(
            base_url=self.base_url,
            headers={"X-API-Key": effective_key},
            timeout=timeout,
        )

    def _raise_for_error(self, response: httpx.Response) -> None:
        if response.status_code == 404:
            raise MemoryNotFoundError("Memory record not found.")
        if response.is_error:
            try:
                detail = response.json().get("detail", response.text)
            except Exception:
                detail = response.text
            raise StorageError(f"Backend API error ({response.status_code}): {detail}")

    def add(
        self,
        content: str | Sequence[str] | Sequence[dict[str, str]],
        user_id: str | None = None,
        session_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> list[str]:
        """Add memory facts, text, or chat messages."""
        payload: str | list[str] | list[dict[str, str]] = (
            content if isinstance(content, str) else list(content)  # type: ignore[assignment]
        )
        resp = self._client.post(
            "/v1/memories",
            json={
                "content": payload,
                "user_id": user_id,
                "session_id": session_id,
                "metadata": metadata or {},
            },
        )
        self._raise_for_error(resp)
        return [str(x) for x in resp.json().get("ids", [])]

    def search(
        self,
        query: str,
        user_id: str | None = None,
        session_id: str | None = None,
        limit: int | None = None,
        threshold: float | None = None,
        metadata_filter: dict[str, Any] | None = None,
    ) -> list[SearchResult]:
        """Search relevant memories by semantic similarity."""
        resp = self._client.post(
            "/v1/memories/search",
            json={
                "query": query,
                "user_id": user_id,
                "session_id": session_id,
                "limit": limit if limit is not None else self.config.default_top_k,
                "threshold": (
                    threshold
                    if threshold is not None
                    else self.config.similarity_threshold
                ),
                "metadata_filter": metadata_filter,
            },
        )
        self._raise_for_error(resp)
        return [
            SearchResult(
                memory=_to_memory_item(item["memory"]),
                score=float(item["score"]),
            )
            for item in resp.json()
        ]

    def update(
        self,
        memory_id: str,
        text: str,
        metadata: dict[str, Any] | None = None,
    ) -> MemoryItem:
        """Update an existing memory's text and optional metadata."""
        payload: dict[str, Any] = {"text": text}
        if metadata is not None:
            payload["metadata"] = metadata
        resp = self._client.put(f"/v1/memories/{memory_id}", json=payload)
        self._raise_for_error(resp)
        return _to_memory_item(resp.json())

    def delete(self, memory_id: str) -> bool:
        """Delete a memory by ID."""
        resp = self._client.delete(f"/v1/memories/{memory_id}")
        if resp.status_code == 404:
            return False
        self._raise_for_error(resp)
        return True

    def close(self) -> None:
        """Close the underlying HTTP client."""
        self._client.close()

    def __enter__(self) -> ZeroContext:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()
