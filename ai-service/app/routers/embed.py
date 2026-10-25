"""
Embedding service — loads sentence-transformers model on startup
and exposes /embed and /embed/batch endpoints.
Model: all-MiniLM-L6-v2 (22MB, 384-dim vectors, fast on CPU)
"""

from __future__ import annotations

import time
from typing import List

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.embedder import get_embedder

router = APIRouter()


# ── Request / Response models ─────────────────────────────────────────────────

class EmbedRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=10_000, description="Text to embed")


class EmbedBatchRequest(BaseModel):
    texts: List[str] = Field(..., min_items=1, max_items=100, description="List of texts to embed")


class EmbedResponse(BaseModel):
    vector:     List[float]
    dimensions: int
    model:      str
    latency_ms: int


class EmbedBatchResponse(BaseModel):
    vectors:    List[List[float]]
    count:      int
    dimensions: int
    model:      str
    latency_ms: int


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.post(
    "",
    response_model=EmbedResponse,
    summary="Get embedding vector for a single text",
    description="Returns a 384-dimensional float32 vector using all-MiniLM-L6-v2.",
)
async def embed_single(req: EmbedRequest) -> EmbedResponse:
    embedder = get_embedder()
    if embedder is None:
        raise HTTPException(status_code=503, detail="Embedding model not loaded yet. Retry in a few seconds.")

    start = time.monotonic()
    vector = embedder.encode(req.text).tolist()
    latency = int((time.monotonic() - start) * 1000)

    return EmbedResponse(
        vector=vector,
        dimensions=len(vector),
        model=embedder.model_name,
        latency_ms=latency,
    )


@router.post(
    "/batch",
    response_model=EmbedBatchResponse,
    summary="Get embedding vectors for a batch of texts",
    description="Returns one 384-dim vector per input text. Max 100 texts per call.",
)
async def embed_batch(req: EmbedBatchRequest) -> EmbedBatchResponse:
    embedder = get_embedder()
    if embedder is None:
        raise HTTPException(status_code=503, detail="Embedding model not loaded yet. Retry in a few seconds.")

    start = time.monotonic()
    vectors = embedder.encode(req.texts).tolist()
    latency = int((time.monotonic() - start) * 1000)

    return EmbedBatchResponse(
        vectors=vectors,
        count=len(vectors),
        dimensions=len(vectors[0]) if vectors else 0,
        model=embedder.model_name,
        latency_ms=latency,
    )
