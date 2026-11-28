from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timezone
from unittest.mock import patch

from fastapi.testclient import TestClient

import main
import security


def test_password_hashing_and_verification() -> None:
    hashed = security.hash_password("super-secret-123")
    assert "$" in hashed
    assert security.verify_password("super-secret-123", hashed)
    assert not security.verify_password("wrong-password", hashed)


def test_access_token_roundtrip() -> None:
    token = security.create_access_token("user-1", "alice@example.com")
    payload = security.verify_access_token(token)
    assert payload is not None
    assert payload["sub"] == "user-1"
    assert payload["email"] == "alice@example.com"
    assert security.verify_access_token(token + "tampered") is None


def test_api_key_generation_and_hashing() -> None:
    plaintext, prefix, key_hash = security.generate_api_key()
    assert plaintext.startswith("zc_live_")
    assert plaintext.startswith(prefix)
    assert security.hash_api_key(plaintext) == key_hash


class _FakeResult:
    def __init__(self, row: dict | None = None, rows: list[dict] | None = None) -> None:
        self._row = row
        self._rows = rows or []

    def fetchone(self) -> dict | None:
        return self._row

    def fetchall(self) -> list[dict]:
        return self._rows


class _FakeConn:
    def __init__(self, state: dict) -> None:
        self.state = state

    def execute(self, sql: str, params: tuple = ()) -> _FakeResult:
        q = " ".join(sql.split()).lower()
        if q.startswith("select id from api_users where email"):
            email = params[0]
            user = self.state["users"].get(email)
            return _FakeResult(row={"id": user["id"]} if user else None)
        if q.startswith("insert into api_users"):
            user_id, email, pw_hash = params
            self.state["users"][email] = {
                "id": user_id,
                "email": email,
                "password_hash": pw_hash,
            }
            return _FakeResult()
        if q.startswith("select id, email, password_hash from api_users"):
            email = params[0]
            return _FakeResult(row=self.state["users"].get(email))
        if q.startswith("insert into api_keys"):
            key_id, user_id, name, prefix, key_hash = params
            now = datetime.now(timezone.utc)
            record = {
                "id": key_id,
                "user_id": user_id,
                "name": name,
                "key_prefix": prefix,
                "key_hash": key_hash,
                "revoked": False,
                "last_used_at": None,
                "created_at": now,
            }
            self.state["keys"][key_id] = record
            return _FakeResult(row=record)
        if q.startswith("select id, name, key_prefix, revoked"):
            user_id = params[0]
            rows = [k for k in self.state["keys"].values() if k["user_id"] == user_id]
            return _FakeResult(rows=rows)
        if q.startswith("update api_keys set last_used_at"):
            key_hash = params[0]
            for k in self.state["keys"].values():
                if k["key_hash"] == key_hash and not k["revoked"]:
                    k["last_used_at"] = datetime.now(timezone.utc)
                    return _FakeResult(row=k)
            return _FakeResult(row=None)
        if q.startswith("update api_keys set revoked = true"):
            key_id, user_id = params
            k = self.state["keys"].get(key_id)
            if k and k["user_id"] == user_id:
                k["revoked"] = True
                return _FakeResult(row={"id": key_id})
            return _FakeResult(row=None)
        if q.startswith("insert into zero_context_memories"):
            mem_id, owner_id, text, _vec, user_id, session_id, _meta = params
            now = datetime.now(timezone.utc)
            rec = {
                "id": mem_id,
                "owner_id": owner_id,
                "text": text,
                "user_id": user_id,
                "session_id": session_id,
                "metadata": {},
                "created_at": now,
                "updated_at": now,
                "score": 0.91,
            }
            self.state["memories"][mem_id] = rec
            return _FakeResult()
        if "from zero_context_memories" in q and "1 - (embedding <=>" in q:
            owner_id = params[1]
            rows = [
                m for m in self.state["memories"].values() if m["owner_id"] == owner_id
            ]
            return _FakeResult(rows=rows)
        if q.startswith("select id, text, user_id, session_id, metadata, created_at, updated_at from zero_context_memories where id ="):
            mem_id, owner_id = params
            m = self.state["memories"].get(mem_id)
            if m and m["owner_id"] == owner_id:
                return _FakeResult(row=m)
            return _FakeResult(row=None)
        if q.startswith("select id, text, user_id, session_id, metadata, created_at, updated_at from zero_context_memories where"):
            owner_id = params[0]
            rows = [
                m for m in self.state["memories"].values() if m["owner_id"] == owner_id
            ]
            return _FakeResult(rows=rows)
        if q.startswith("delete from zero_context_memories where id ="):
            mem_id, owner_id = params
            m = self.state["memories"].get(mem_id)
            if m and m["owner_id"] == owner_id:
                del self.state["memories"][mem_id]
                return _FakeResult(row={"id": mem_id})
            return _FakeResult(row=None)
        if q.startswith("update zero_context_memories set text ="):
            text, _vec = params[0], params[1]
            mem_id, owner_id = params[-2], params[-1]
            m = self.state["memories"].get(mem_id)
            if m and m["owner_id"] == owner_id:
                m["text"] = text
                m["updated_at"] = datetime.now(timezone.utc)
                return _FakeResult(row=m)
            return _FakeResult(row=None)
        if q.startswith("delete from zero_context_memories where"):
            owner_id = params[0]
            to_delete = [
                k for k, m in self.state["memories"].items() if m["owner_id"] == owner_id
            ]
            for k in to_delete:
                del self.state["memories"][k]
            return _FakeResult(rows=[{"id": k} for k in to_delete])
        return _FakeResult()

    def commit(self) -> None:
        return None


def test_full_account_key_and_memory_lifecycle() -> None:
    state: dict = {"users": {}, "keys": {}, "memories": {}}

    @contextmanager
    def fake_get_db():
        yield _FakeConn(state)

    with (
        patch("main.init_db"),
        patch("main.close_pool"),
        patch("controllers.auth_controller.get_db", side_effect=fake_get_db),
        patch("controllers.keys_controller.get_db", side_effect=fake_get_db),
        patch("controllers.memories_controller.get_db", side_effect=fake_get_db),
        TestClient(main.app) as client,
    ):
        reg = client.post(
            "/auth/register",
            json={"email": "alice@example.com", "password": "password123"},
        )
        assert reg.status_code == 201
        token = reg.json()["access_token"]
        auth_headers = {"Authorization": f"Bearer {token}"}

        created_key = client.post(
            "/keys", json={"name": "prod-agent"}, headers=auth_headers
        )
        assert created_key.status_code == 201
        api_key = created_key.json()["api_key"]
        sdk_headers = {"X-API-Key": api_key}

        added = client.post(
            "/v1/memories",
            json={"content": ["User likes Python.", "User uses FastAPI."], "user_id": "u1"},
            headers=sdk_headers,
        )
        assert added.status_code == 201
        ids = added.json()["ids"]
        assert len(ids) == 2

        searched = client.post(
            "/v1/memories/search",
            json={"query": "Python", "user_id": "u1"},
            headers=sdk_headers,
        )
        assert searched.status_code == 200
        assert len(searched.json()) == 2

        compiled = client.post(
            "/v1/memories/compile",
            json={"query": "Python", "user_id": "u1"},
            headers=sdk_headers,
        )
        assert compiled.status_code == 200
        assert "User likes Python." in compiled.json()["context"]

        fetched = client.get(f"/v1/memories/{ids[0]}", headers=sdk_headers)
        assert fetched.status_code == 200
        assert fetched.json()["id"] == ids[0]

        listed = client.get("/v1/memories", headers=sdk_headers)
        assert listed.status_code == 200
        assert len(listed.json()) == 2

        updated = client.put(
            f"/v1/memories/{ids[0]}",
            json={"text": "User loves Python and Go."},
            headers=sdk_headers,
        )
        assert updated.status_code == 200
        assert updated.json()["text"] == "User loves Python and Go."

        deleted = client.delete(f"/v1/memories/{ids[0]}", headers=sdk_headers)
        assert deleted.status_code == 204

        cleared = client.delete("/v1/memories", headers=sdk_headers)
        assert cleared.status_code == 200
        assert cleared.json()["deleted"] == 1
