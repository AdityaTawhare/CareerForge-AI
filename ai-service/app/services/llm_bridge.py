"""
LLM Bridge — calls the Node.js LLM Gateway from Python AI service.
Uses an internal HTTP call to /api/ai/generate on the Node server.
Falls back to direct Gemini SDK if Node server is unreachable.
"""

from __future__ import annotations

import os
import logging
import httpx

logger = logging.getLogger(__name__)

NODE_SERVER_URL = os.getenv("SERVER_URL", "http://localhost:5000")
INTERNAL_SECRET = os.getenv("INTERNAL_API_SECRET", "")   # shared secret header


def call_llm(prompt: str, max_tokens: int = 4096) -> str:
    """
    Call the LLM Gateway via Node.js server (preferred).
    Falls back to direct Gemini SDK if server is unavailable.

    Args:
        prompt: The prompt string to send
        max_tokens: Max tokens for response

    Returns:
        str: Raw LLM text response
    """
    # Try Node.js gateway first (handles caching, quotas, circuit-breaker)
    try:
        with httpx.Client(timeout=30.0) as client:
            response = client.post(
                f"{NODE_SERVER_URL}/api/ai/generate",
                json={
                    "promptName":    "__raw__",
                    "variables":     {"__prompt__": prompt},
                    "cacheTTL":      0,           # no cache for raw parse calls
                    "opts":          {"maxTokens": max_tokens},
                },
                headers={
                    "Content-Type":    "application/json",
                    "X-Internal-Call": INTERNAL_SECRET,
                },
            )
            if response.status_code == 200:
                data = response.json()
                # data.data is the generated text
                return data.get("data") or data.get("data", {}).get("text", "") or ""
    except Exception as e:
        logger.warning(f"Node.js LLM Gateway unreachable: {e} — falling back to direct Gemini")

    # Direct Gemini fallback
    return _call_gemini_direct(prompt, max_tokens)


def _call_gemini_direct(prompt: str, max_tokens: int = 4096) -> str:
    """Direct Gemini API call as fallback."""
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        raise RuntimeError("No GEMINI_API_KEY configured and Node.js gateway is unreachable")

    import google.generativeai as genai
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel(
        "gemini-2.5-flash",
        generation_config={"temperature": 0.2, "max_output_tokens": max_tokens},
    )
    response = model.generate_content(prompt)
    return response.text
