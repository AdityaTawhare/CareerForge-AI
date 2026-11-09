"""
CareerForge AI — FastAPI application entry point.

Services grow per phase:
  Phase 1:  /health
  Phase 5:  /embed, /embed/batch
  Phase 6:  /parse/resume
  Phase 9:  /parse/jd, /company/draft
  Phase 10: /match/resume-jd, /gap/analyze
  Phase 14: /speech/transcribe, /speech/analyze
"""

import time
import psutil
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.services.embedder import init_embedder, get_embedder
from app.routers import embed

settings = get_settings()

# Record startup time
_start_time = time.time()


# ── Lifespan (startup / shutdown) ─────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load models on startup, clean up on shutdown."""
    import asyncio
    loop = asyncio.get_event_loop()
    # Load embedding model in thread-pool so it doesn't block the event loop
    await loop.run_in_executor(None, lambda: init_embedder(settings.EMBEDDING_MODEL))
    yield
    # Shutdown: nothing to clean up (GC handles model)


# ── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="CareerForge AI — Python AI Service",
    description="Resume parsing, embeddings, semantic matching, scoring, and RAG pipelines.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


# ── CORS ──────────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.SERVER_URL, "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routers ───────────────────────────────────────────────────────────────────

from app.routers import parse as parse_router
from app.routers import analyze as analyze_router
from app.routers import gap as gap_router
from app.routers import speech as speech_router

app.include_router(embed.router,          prefix="/embed",   tags=["Embeddings"])
app.include_router(parse_router.router,   prefix="/parse",   tags=["Resume Parsing"])
app.include_router(analyze_router.router, prefix="/analyze", tags=["Resume Analysis"])
app.include_router(analyze_router.router, prefix="/extract", tags=["Skill Extraction"])
app.include_router(gap_router.router)
app.include_router(speech_router.router,  prefix="/speech",  tags=["Speech Analytics"])


# ── Health endpoint ───────────────────────────────────────────────────────────

@app.get("/health", tags=["System"], summary="AI service health check")
async def health():
    """
    Returns service status, uptime, loaded models, memory usage, and demo mode flag.
    """
    uptime_seconds = int(time.time() - _start_time)
    embedder = get_embedder()

    # Memory stats
    process = psutil.Process()
    mem_mb  = round(process.memory_info().rss / 1024 / 1024, 1)

    return {
        "success":     True,
        "status":      "ok",
        "service":     "careerforge-ai-service",
        "environment": settings.APP_ENV,
        "timestamp":   datetime.now(timezone.utc).isoformat(),
        "uptime":      uptime_seconds,
        "demo_mode":   settings.DEMO_MODE,
        "memory_mb":   mem_mb,
        "models": {
            "embedding": {
                "name":   embedder.model_name if embedder else None,
                "loaded": embedder is not None and embedder.is_loaded,
            },
            "spacy": None,  # Phase 6
        },
    }


# ── Root ──────────────────────────────────────────────────────────────────────

@app.get("/", include_in_schema=False)
async def root():
    return {"message": "CareerForge AI Service. See /docs for API reference."}
