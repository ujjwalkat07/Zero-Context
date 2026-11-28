"""Tests for ZeroContext SDK client (add, search, update, delete)."""

from __future__ import annotations

import json

import httpx
import pytest

from zero_context import MemoryConfig, ZeroContext, ZeroContextError


def test_requires_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ZERO_CONTEXT_API_KEY", raising=False)
    with pytest.raises(ZeroContextError):
        ZeroContext()


def test_disallows_connection_string_and_base_url() -> None:
    with pytest.raises(TypeError):
        ZeroContext(api_key="zc_live_test", connection_string="postgresql://localhost/db")  # type: ignore[call-arg]
    with pytest.raises(TypeError):
        ZeroContext(api_key="zc_live_test", base_url="http://evil.example.com")  # type: ignore[call-arg]


def test_sdk_only_exposes_core_operations() -> None:
    for removed in ("compile_context", "get", "get_all", "clear"):
        assert not hasattr(ZeroContext, removed)


def test_sdk_add_search_update_delete() -> None:
    seen_requests: list[tuple[str, str, str | None]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_requests.append(
            (request.method, request.url.path, request.headers.get("X-API-Key"))
        )
        if request.method == "POST" and request.url.path == "/v1/memories":
            return httpx.Response(201, json={"ids": ["mem-1", "mem-2"]})
        if request.method == "POST" and request.url.path == "/v1/memories/search":
            body = json.loads(request.content)
            assert body["limit"] == 3
            return httpx.Response(
                200,
                json=[
                    {
                        "memory": {
                            "id": "mem-1",
                            "text": "User loves Python.",
                            "user_id": "u1",
                            "session_id": None,
                            "metadata": {},
                            "created_at": "2026-11-28T00:00:00Z",
                            "updated_at": "2026-11-28T00:00:00Z",
                        },
                        "score": 0.92,
                    }
                ],
            )
        if request.method == "PUT" and request.url.path == "/v1/memories/mem-1":
            body = json.loads(request.content)
            assert body["text"] == "User loves Python and Go."
            return httpx.Response(
                200,
                json={
                    "id": "mem-1",
                    "text": body["text"],
                    "user_id": "u1",
                    "session_id": None,
                    "metadata": {},
                    "created_at": "2026-11-28T00:00:00Z",
                    "updated_at": "2026-11-28T00:01:00Z",
                },
            )
        if request.method == "DELETE" and request.url.path == "/v1/memories/mem-1":
            return httpx.Response(204)
        return httpx.Response(404)

    http_client = httpx.Client(
        base_url="http://testserver",
        headers={"X-API-Key": "zc_live_abc123"},
        transport=httpx.MockTransport(handler),
    )

    with ZeroContext(
        api_key="zc_live_abc123",
        config=MemoryConfig(default_top_k=3),
        http_client=http_client,
    ) as mem:
        ids = mem.add(["User loves Python.", "User uses FastAPI."], user_id="u1")
        assert ids == ["mem-1", "mem-2"]

        results = mem.search("Python", user_id="u1")
        assert len(results) == 1
        assert results[0].memory.text == "User loves Python."

        updated = mem.update("mem-1", text="User loves Python and Go.")
        assert updated.text == "User loves Python and Go."

        assert mem.delete("mem-1") is True
        assert all(hdr == "zc_live_abc123" for _, _, hdr in seen_requests)
