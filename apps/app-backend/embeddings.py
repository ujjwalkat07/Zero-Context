"""Server-side embedding helper using Google Gemini."""

from __future__ import annotations

from fastapi import HTTPException, status
from google import genai

from config import settings

EMBEDDING_DIM = 768


def embed_texts(texts: list[str], dimension: int = EMBEDDING_DIM) -> list[list[float]]:
    """Embed a batch of texts using Google Gemini."""
    if not texts:
        return []

    key = settings.gemini_api_key
    if not key or key.startswith("AIzaSyYour"):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="GEMINI_API_KEY is not configured on the server.",
        )

    client = genai.Client(api_key=key)
    response = client.models.embed_content(
        model="gemini-embedding-001",
        contents=list(texts),
        config=genai.types.EmbedContentConfig(output_dimensionality=dimension),
    )
    if not response.embeddings:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini API returned empty embeddings.",
        )

    return [
        [float(x) for x in emb.values] if emb.values else [0.0] * dimension
        for emb in response.embeddings
    ]
