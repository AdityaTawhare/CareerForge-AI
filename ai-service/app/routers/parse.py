"""
Resume parsing router — Phase 6
Endpoints:
  POST /parse/resume   — accept uploaded file, extract + parse, return structured JSON
"""

from __future__ import annotations

import time
import logging
from typing import Optional

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel, Field

from app.services.resume_parser import (
    extract_text,
    is_resume,
    parse_resume,
    SCANNED_TEXT_THRESHOLD,
)

logger = logging.getLogger(__name__)
router = APIRouter()

MAX_FILE_SIZE = 5 * 1024 * 1024   # 5 MB
ALLOWED_TYPES = {
    "application/pdf":             "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/msword":          "docx",
}


# ── Response models ───────────────────────────────────────────────────────────

class ParseResumeResponse(BaseModel):
    success:        bool = True
    file_type:      str
    is_scanned:     bool
    is_resume:      bool
    sections_found: list[str]
    parsed:         dict
    confidence:     dict
    raw_text:       Optional[str] = None
    latency_ms:     int


# ── Endpoint ─────────────────────────────────────────────────────────────────

@router.post(
    "/resume",
    response_model=ParseResumeResponse,
    summary="Parse a resume file (PDF or DOCX)",
    description=(
        "Accepts a PDF or DOCX resume file (max 5 MB). "
        "Returns structured JSON with per-field confidence scores. "
        "Set `include_raw_text=true` to also return the raw extracted text."
    ),
)
async def parse_resume_endpoint(
    file:             UploadFile = File(..., description="PDF or DOCX resume file"),
    include_raw_text: bool       = Form(False, description="Include raw extracted text in response"),
    use_llm:          bool       = Form(True,  description="Use LLM to fill parsing gaps"),
) -> ParseResumeResponse:

    start = time.monotonic()

    # ── File type validation ──────────────────────────────────────────────────
    content_type = file.content_type or ""
    filename     = file.filename or "resume.pdf"

    if content_type not in ALLOWED_TYPES and not (
        filename.lower().endswith(".pdf") or filename.lower().endswith(".docx")
    ):
        raise HTTPException(
            status_code=415,
            detail="Only PDF and DOCX files are supported. Please upload one of those formats."
        )

    # ── File size validation ──────────────────────────────────────────────────
    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large ({round(len(file_bytes)/1024/1024, 1)} MB). Maximum allowed size is 5 MB."
        )

    # ── Text extraction ───────────────────────────────────────────────────────
    try:
        raw_text, file_type, is_scanned = extract_text(file_bytes, filename)
    except ValueError as e:
        raise HTTPException(status_code=415, detail=str(e))
    except Exception as e:
        logger.error(f"Text extraction failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to extract text from the file. It may be corrupted.")

    # ── Scanned PDF warning (but continue processing) ─────────────────────────
    if is_scanned:
        logger.warning(f"Possible scanned PDF: {filename} (text length: {len(raw_text.strip())})")

    # ── Resume validation ─────────────────────────────────────────────────────
    resume_valid, sections_found = is_resume(raw_text)

    # ── LLM function setup ────────────────────────────────────────────────────
    llm_fn = None
    if use_llm:
        try:
            from app.services.llm_bridge import call_llm
            llm_fn = call_llm
        except ImportError:
            logger.warning("LLM bridge not available — parsing with rules only")

    # ── Parse ─────────────────────────────────────────────────────────────────
    result = parse_resume(raw_text, use_llm_fallback=use_llm, llm_fn=llm_fn)

    latency = int((time.monotonic() - start) * 1000)
    logger.info({
        "event":    "resume_parsed",
        "file":     filename,
        "type":     file_type,
        "is_valid": resume_valid,
        "sections": sections_found,
        "latency":  latency,
    })

    return ParseResumeResponse(
        success        = True,
        file_type      = file_type,
        is_scanned     = is_scanned,
        is_resume      = resume_valid,
        sections_found = sections_found,
        parsed         = result["parsed"],
        confidence     = result["confidence"],
        raw_text       = raw_text if include_raw_text else None,
        latency_ms     = latency,
    )
