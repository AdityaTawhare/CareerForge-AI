"""
Phase 14 — Voice & Behaviour Analytics
Speech transcription (Groq Whisper fallback) and speech analysis router.
"""

import re
import os
import httpx
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

# ── Filler words list ─────────────────────────────────────────────────────────

FILLER_WORDS = [
    r"\bum\b", r"\buh\b", r"\blike\b", r"\byou know\b",
    r"\bbasically\b", r"\bsort of\b", r"\bkind of\b",
    r"\bi mean\b", r"\bactually\b", r"\bright\b", r"\bso\b",
]

ASSERTIVE_PHRASES = [
    r"\bi (implemented|designed|built|created|developed|led|managed|solved|architected)\b",
    r"\bdefinitely\b", r"\bcertainly\b", r"\cabsolutely\b",
    r"\bi am confident\b", r"\bwe achieved\b", r"\bsuccessfully\b",
]

HEDGING_PHRASES = [
    r"\bi think\b", r"\bi guess\b", r"\bmaybe\b", r"\bprobably\b",
    r"\bperhaps\b", r"\bi'm not sure\b", r"\bkind of\b", r"\bsort of\b",
    r"\bi believe\b", r"\bif i recall\b",
]


# ── Models ────────────────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    transcript: str
    duration_secs: Optional[float] = None


class AnalyzeResponse(BaseModel):
    wpm: float
    word_count: int
    filler_count: int
    filler_words_found: list[str]
    assertive_count: int
    hedging_count: int
    confidence_score: float   # 0–100
    sentiment_label: str      # "confident" | "neutral" | "uncertain"
    disclaimer: str


# ── POST /speech/transcribe ───────────────────────────────────────────────────

@router.post("/transcribe", summary="Transcribe audio via Groq Whisper")
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Accept an audio file (webm/wav/mp3) and transcribe it using Groq Whisper.
    Falls back to empty transcript if GROQ_API_KEY is absent.
    No audio is stored server-side.
    """
    groq_key = os.getenv("GROQ_API_KEY", "")
    if not groq_key:
        return {
            "success": True,
            "transcript": "",
            "note": "Groq API key not configured — transcription unavailable. Use browser STT.",
        }

    audio_bytes = await file.read()
    if len(audio_bytes) > 25 * 1024 * 1024:   # 25 MB Groq limit
        raise HTTPException(status_code=413, detail="Audio file too large (max 25 MB)")

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {groq_key}"},
                files={"file": (file.filename or "audio.webm", audio_bytes, file.content_type or "audio/webm")},
                data={"model": "whisper-large-v3-turbo", "response_format": "json"},
            )
        resp.raise_for_status()
        result = resp.json()
        return {"success": True, "transcript": result.get("text", "")}
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=502, detail=f"Groq API error: {e.response.text}")
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Transcription failed: {str(e)}")


# ── POST /speech/analyze ──────────────────────────────────────────────────────

@router.post("/analyze", response_model=AnalyzeResponse, summary="Analyse transcript for speech metrics")
async def analyze_speech(body: AnalyzeRequest):
    """
    Compute WPM, filler words, confidence indicators from a transcript.
    All computation is local — no external API call.
    Results are labelled as indicators, not judgments.
    """
    text = body.transcript.strip()
    if not text:
        return AnalyzeResponse(
            wpm=0, word_count=0, filler_count=0, filler_words_found=[],
            assertive_count=0, hedging_count=0, confidence_score=50,
            sentiment_label="neutral",
            disclaimer="No transcript provided — metrics are illustrative only.",
        )

    words = re.findall(r"\b\w+\b", text.lower())
    word_count = len(words)

    # WPM
    duration = body.duration_secs or max(word_count / 2.5, 1)   # estimate ~150 WPM if no duration
    wpm = round((word_count / duration) * 60, 1)

    # Fillers
    filler_found: list[str] = []
    for pattern in FILLER_WORDS:
        matches = re.findall(pattern, text, re.IGNORECASE)
        filler_found.extend(matches)
    filler_count = len(filler_found)

    # Assertive vs hedging
    assertive_count = sum(len(re.findall(p, text, re.IGNORECASE)) for p in ASSERTIVE_PHRASES)
    hedging_count   = sum(len(re.findall(p, text, re.IGNORECASE)) for p in HEDGING_PHRASES)

    # Confidence score (0–100)
    total_signals = assertive_count + hedging_count + filler_count
    if total_signals == 0:
        confidence_score = 60.0
    else:
        positive = assertive_count
        negative = hedging_count + filler_count * 0.5
        confidence_score = round(max(0, min(100, 50 + (positive - negative) / total_signals * 50)), 1)

    # Label
    if confidence_score >= 68:
        label = "confident"
    elif confidence_score >= 42:
        label = "neutral"
    else:
        label = "uncertain"

    return AnalyzeResponse(
        wpm=wpm,
        word_count=word_count,
        filler_count=filler_count,
        filler_words_found=list(set(f.lower() for f in filler_found))[:10],
        assertive_count=assertive_count,
        hedging_count=hedging_count,
        confidence_score=confidence_score,
        sentiment_label=label,
        disclaimer=(
            "These metrics are communication indicators, not judgments of your ability. "
            "Speech patterns vary naturally across individuals and contexts."
        ),
    )

