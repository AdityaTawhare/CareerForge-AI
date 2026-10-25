"""
Embedder service — singleton wrapper around sentence-transformers.
Loaded once at application startup to avoid re-loading on every request.
"""

from __future__ import annotations

import threading
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# Global singleton
_embedder: Optional["EmbedderService"] = None
_lock = threading.Lock()


class EmbedderService:
    """Wraps a SentenceTransformer model with lazy loading."""

    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        self.model_name  = model_name
        self._model      = None
        self._loaded     = False
        self._load_error: Optional[str] = None

    def load(self) -> None:
        """Load the model (blocking). Call this during app startup."""
        try:
            from sentence_transformers import SentenceTransformer
            logger.info(f"Loading embedding model: {self.model_name}")
            self._model  = SentenceTransformer(self.model_name)
            self._loaded = True
            logger.info(f"Embedding model loaded successfully: {self.model_name}")
        except Exception as e:
            self._load_error = str(e)
            logger.error(f"Failed to load embedding model: {e}")

    def encode(self, texts, **kwargs):
        """Encode text(s) → numpy array of float32 vectors."""
        if not self._loaded or self._model is None:
            raise RuntimeError("Embedding model not loaded")
        import numpy as np
        result = self._model.encode(texts, **kwargs)
        # Ensure consistent float32 output
        return np.array(result, dtype=np.float32)

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def load_error(self) -> Optional[str]:
        return self._load_error


def init_embedder(model_name: str = "all-MiniLM-L6-v2") -> EmbedderService:
    """Initialise and return the global embedder singleton."""
    global _embedder
    with _lock:
        if _embedder is None:
            _embedder = EmbedderService(model_name)
            _embedder.load()
    return _embedder


def get_embedder() -> Optional[EmbedderService]:
    """Return the loaded embedder or None if not yet ready."""
    return _embedder if (_embedder and _embedder.is_loaded) else None
