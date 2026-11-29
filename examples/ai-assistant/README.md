# Zero-Context AI Assistant Example

A small terminal AI assistant built with the official [`zero-context`](https://pypi.org/project/zero-context/) SDK and Google Gemini.

## Setup

```bash
cd examples/ai-assistant
pip install -r requirements.txt
cp .env.example .env
```

Fill in `ZERO_CONTEXT_API_KEY` (generated from the Zero-Context `/dashboard`) and `GEMINI_API_KEY` in `.env`.

## Run

```bash
python app.py
```

## Supported Commands
- Normal text: Searches recalled memories, generates a Gemini reply, and stores the new turn with `mem.add(...)`.
- `/search <query>`: Runs `mem.search(...)` and prints matching memory IDs and scores.
- `/update <id> <text>`: Runs `mem.update(...)` on a stored memory.
- `/delete <id>`: Runs `mem.delete(...)` on a stored memory.
- `/exit`: Exits cleanly.
