# Zero-Context SDK

Lightweight Python SDK for the Zero-Context memory engine API.

## Installation

```bash
uv add zero-context
```

## Quickstart

```python
from zero_context import MemoryConfig, ZeroContext

mem = ZeroContext(
    api_key="zc_live_your_api_key",
    base_url="http://localhost:8000",
    config=MemoryConfig(default_top_k=5),
)

# 1. Add Memory
ids = mem.add(
    [
        "User prefers Python and Rust for backend development.",
        "User's favorite framework is FastAPI.",
    ],
    user_id="user_alice",
)

# 2. Search Memory
results = mem.search("What stack does the user prefer?", user_id="user_alice")

# 3. Update Memory
updated = mem.update(ids[0], text="User prefers Python, Rust, and Go.")

# 4. Delete Memory
mem.delete(ids[1])
```

## Testing

```bash
uv run python -m pytest
uv run python -m ruff check .
uv run python -m mypy
```
