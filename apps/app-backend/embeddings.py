"""Server-side embedding helper using Google Gemini with deterministic offline fallback."""

from __future__ import annotations

import hashlib

from google import genai

from config import settings

EMBEDDING_DIM = 768


def _fallback_embed(text: str, dimension: int = EMBEDDING_DIM) -> list[float]:
    cleaned = text.lower().strip()
    if not cleaned:
        return [0.0] * dimension
    vec = [0.0] * dimension
    for word in cleaned.split():
        digest = hashlib.sha256(word.encode("utf-8")).digest()
        idx = int.from_bytes(digest[:4], byteorder="little") % dimension
        sign = 1.0 if (digest[4] % 2 == 0) else -1.0
        vec[idx] += sign * 1.5
    norm = sum(x * x for x in vec) ** 0.5
    return [x / norm for x in vec] if norm > 1e-12 else vec


def embed_texts(texts: list[str], dimension: int = EMBEDDING_DIM) -> list[list[float]]:
    """Embed a batch of texts using Gemini, or deterministic fallback if no key is configured."""
    if not texts:
        return []
    key = settings.gemini_api_key
    if key and not key.startswith("AIzaSyYour"):
        client = genai.Client(api_key=key)
        response = client.models.embed_content(
            model="gemini-embedding-001",
            contents=list(texts),
            config=genai.types.EmbedContentConfig(output_dimensionality=dimension),
        )
        if response.embeddings:
            return [
                [float(x) for x in emb.values] if emb.values else [0.0] * dimension
                for emb in response.embeddings
            ]
    return [_fallback_embed(t, dimension) for t in texts]
