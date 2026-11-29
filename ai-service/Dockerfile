# Hugging Face Spaces / Docker configuration for CareerForge AI Python Service
# Uses Python 3.11 + CPU PyTorch + Sentence-BERT all-MiniLM-L6-v2

FROM python:3.11-slim

# Create non-root user (recommended by Hugging Face Spaces)
RUN useradd -m -u 1000 user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/home/user/.cache/huggingface \
    APP_ENV=production \
    APP_PORT=7860

WORKDIR /app

# Install minimal system deps for PyMuPDF / pdfplumber / healthchecks
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY --chown=user:user requirements.txt .

# Install CPU-only PyTorch first to keep image compact inside free-tier disk limits,
# then install the rest of requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir torch==2.5.0 --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r requirements.txt

COPY --chown=user:user app/ ./app/
RUN mkdir -p /home/user/.cache/huggingface && chown -R user:user /home/user /app

USER user

# Hugging Face Spaces routes traffic to port 7860 by default (override via PORT env var)
EXPOSE 7860

HEALTHCHECK --interval=30s --timeout=10s --start-period=45s --retries=3 \
    CMD curl -f http://localhost:${PORT:-7860}/health || exit 1

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]

