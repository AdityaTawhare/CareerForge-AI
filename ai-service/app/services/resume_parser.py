"""
Resume Parser Service — Phase 6

Pipeline:
  1. Text extraction  : PyMuPDF (PDF) → pdfplumber fallback → python-docx (DOCX)
  2. Scanned PDF check: if text < 100 chars → warn user
  3. Is-resume check  : look for section headings (Education, Skills, etc.)
  4. Structured parse : regex rules + spaCy NER → LLM fills gaps
  5. Confidence scores: high (regex), medium (spaCy NER), low (LLM-inferred)
"""

from __future__ import annotations

import re
import json
import logging
from typing import Any

logger = logging.getLogger(__name__)


# ── Section heading keywords ──────────────────────────────────────────────────

RESUME_SECTIONS = {
    "contact":        r"(?i)(contact|personal\s+info|personal\s+details)",
    "summary":        r"(?i)(summary|objective|profile|about\s+me|career\s+objective)",
    "education":      r"(?i)(education|academic|qualification|degree)",
    "experience":     r"(?i)(experience|work\s+history|employment|internship|intern)",
    "skills":         r"(?i)(skills|technical\s+skills|competencies|technologies|tools)",
    "projects":       r"(?i)(projects|personal\s+projects|academic\s+projects|portfolio)",
    "certifications": r"(?i)(certifications?|certificates?|courses?|training)",
    "achievements":   r"(?i)(achievements?|awards?|honours?|honors?|accomplishments?)",
}

MIN_RESUME_SECTIONS = 2   # at least 2 section headings to be considered a resume
SCANNED_TEXT_THRESHOLD = 100   # chars; below this we warn


# ── Text extraction ───────────────────────────────────────────────────────────

def extract_text_from_pdf(file_bytes: bytes) -> tuple[str, bool]:
    """
    Returns (text, is_scanned).
    Tries PyMuPDF first; falls back to pdfplumber for table-heavy PDFs.
    """
    text = ""
    try:
        import pymupdf as fitz  # PyMuPDF (v2+: use 'pymupdf' instead of deprecated 'fitz')
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        for page in doc:
            text += page.get_text()
        doc.close()
    except Exception as e:
        logger.warning(f"PyMuPDF failed: {e} — trying pdfplumber")

    # Fallback: pdfplumber (better for tables)
    if len(text.strip()) < SCANNED_TEXT_THRESHOLD:
        try:
            import pdfplumber, io
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for page in pdf.pages:
                    t = page.extract_text()
                    if t:
                        text += t + "\n"
        except Exception as e:
            logger.warning(f"pdfplumber failed: {e}")

    is_scanned = len(text.strip()) < SCANNED_TEXT_THRESHOLD
    return text, is_scanned


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from a DOCX file using python-docx."""
    import docx, io
    doc = docx.Document(io.BytesIO(file_bytes))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n".join(paragraphs)


def extract_text(file_bytes: bytes, filename: str) -> tuple[str, str, bool]:
    """
    Returns (text, file_type, is_scanned).
    file_type: 'pdf' | 'docx'
    """
    name = filename.lower()
    if name.endswith(".pdf"):
        text, is_scanned = extract_text_from_pdf(file_bytes)
        return text, "pdf", is_scanned
    elif name.endswith(".docx"):
        text = extract_text_from_docx(file_bytes)
        return text, "docx", False
    else:
        raise ValueError(f"Unsupported file type: {filename}. Only PDF and DOCX are supported.")


# ── Resume validation ─────────────────────────────────────────────────────────

def is_resume(text: str) -> tuple[bool, list[str]]:
    """
    Heuristic check: count how many resume section headings are found.
    Returns (is_resume, found_sections).
    """
    found = []
    for section, pattern in RESUME_SECTIONS.items():
        if re.search(pattern, text):
            found.append(section)
    return len(found) >= MIN_RESUME_SECTIONS, found


# ── Regex-based field extraction (high confidence) ───────────────────────────

def extract_contact(text: str) -> tuple[dict, dict]:
    """Extract contact details using regex. Returns (data, confidence)."""
    data = {}
    conf = {}

    # Email
    email_match = re.search(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b", text)
    if email_match:
        data["email"] = email_match.group()
        conf["email"] = "high"

    # Phone (Indian + international)
    phone_match = re.search(r"(?:\+91[\-\s]?)?[6-9]\d{9}\b|\+?\d[\d\s\-]{9,14}\d", text)
    if phone_match:
        data["phone"] = re.sub(r"[\s\-]", "", phone_match.group())
        conf["phone"] = "high"

    # LinkedIn
    li_match = re.search(r"linkedin\.com/in/[\w\-]+", text, re.IGNORECASE)
    if li_match:
        data["linkedin"] = "https://www." + li_match.group()
        conf["linkedin"] = "high"

    # GitHub
    gh_match = re.search(r"github\.com/[\w\-]+", text, re.IGNORECASE)
    if gh_match:
        data["github"] = "https://www." + gh_match.group()
        conf["github"] = "high"

    # Portfolio / personal website
    port_match = re.search(
        r"https?://(?!github|linkedin)[\w.\-]+\.[\w]{2,}(?:/[\w\-._~:/?#\[\]@!$&'()*+,;=]*)?",
        text, re.IGNORECASE
    )
    if port_match:
        data["portfolio"] = port_match.group()
        conf["portfolio"] = "high"

    # CGPA
    cgpa_match = re.search(r"(?:cgpa|gpa|score)[:\s]*([0-9]\.[0-9]{1,2})", text, re.IGNORECASE)
    if cgpa_match:
        data["cgpa"] = float(cgpa_match.group(1))
        conf["cgpa"] = "high"

    # Candidate name heuristic (first 5 lines, looking for clean capitalized name)
    for line in [l.strip() for l in text[:600].splitlines() if l.strip()][:5]:
        if any(c in line for c in ["@", "http", "www.", ":", "|", "/", "\\"]) or any(ch.isdigit() for ch in line):
            continue
        words = line.split()
        if 2 <= len(words) <= 4 and all(w[0].isupper() and (w.isalpha() or w.endswith(".")) for w in words):
            data["name"] = line
            conf["name"] = "medium"
            break

    return data, conf


def extract_skills_regex(text: str) -> list[str]:
    """
    Extract skills by looking for the Skills section and parsing its content.
    Returns a flat list of skill names (medium confidence).
    """
    # Find the Skills section
    skills_match = re.search(
        r"(?i)(?:technical\s+)?skills?\s*[:\-\n](.*?)(?:\n[A-Z][A-Za-z\s]+:|\Z)",
        text, re.DOTALL
    )
    if not skills_match:
        return []

    skills_text = skills_match.group(1)
    # Split on commas, pipes, bullets, newlines
    raw = re.split(r"[,|\n•·\-–]\s*", skills_text)
    skills = [s.strip() for s in raw if 2 < len(s.strip()) < 50]
    return list(dict.fromkeys(skills))[:40]   # deduplicate, limit 40


# ── spaCy NER (medium confidence) ────────────────────────────────────────────

def extract_with_spacy(text: str) -> dict:
    """
    Use spaCy NER to extract PERSON (name), ORG, GPE (location).
    Returns partial data dict with 'medium' confidence.
    """
    data = {}
    try:
        import spacy
        try:
            nlp = spacy.load("en_core_web_sm")
        except OSError:
            logger.warning("spaCy model not installed — skipping NER")
            return data

        # Only run on first 500 chars for speed (contact info is always at top)
        doc = nlp(text[:800])
        for ent in doc.ents:
            if ent.label_ == "PERSON" and "name" not in data:
                data["name"] = ent.text
            elif ent.label_ == "GPE" and "location" not in data:
                data["location"] = ent.text
    except Exception as e:
        logger.warning(f"spaCy extraction failed: {e}")
    return data


# ── Main parse function ───────────────────────────────────────────────────────

def parse_resume(text: str, use_llm_fallback: bool = True, llm_fn=None) -> dict[str, Any]:
    """
    Full resume parse pipeline.

    Args:
        text: Raw extracted text from PDF/DOCX
        use_llm_fallback: If True and llm_fn provided, use LLM to fill gaps
        llm_fn: Callable(prompt: str) -> str  — the LLM generate function

    Returns:
        {
          parsed: { contact, summary, education, skills, experience,
                    projects, certifications, achievements, links },
          confidence: { overall: float, perField: {...} },
          sections_found: [...],
          is_scanned: bool,
          is_resume: bool,
        }
    """
    contact_data, contact_conf = extract_contact(text)
    skills_list = extract_skills_regex(text)
    spacy_data  = extract_with_spacy(text)

    # Merge contact (regex wins over spaCy)
    name = contact_data.get("name") or spacy_data.get("name", "")
    location = contact_data.get("location") or spacy_data.get("location", "")

    contact = {
        "name":      name,
        "email":     contact_data.get("email", ""),
        "phone":     contact_data.get("phone", ""),
        "location":  location,
        "linkedin":  contact_data.get("linkedin", ""),
        "github":    contact_data.get("github", ""),
        "portfolio": contact_data.get("portfolio", ""),
    }

    confidence = {
        "email":    contact_conf.get("email",    "low"),
        "phone":    contact_conf.get("phone",    "low"),
        "linkedin": contact_conf.get("linkedin", "low"),
        "github":   contact_conf.get("github",   "low"),
        "name":     contact_conf.get("name") or ("medium" if spacy_data.get("name") else "low"),
        "skills":   "medium" if skills_list else "low",
    }

    parsed = {
        "contact":        contact,
        "summary":        "",
        "education":      [],
        "skills":         [{"name": s, "category": "general", "level": ""} for s in skills_list],
        "experience":     [],
        "projects":       [],
        "certifications": [],
        "achievements":   [],
        "links":          [],
    }

    # ── LLM fallback to fill gaps ─────────────────────────────────────────────
    if use_llm_fallback and llm_fn and len(text) > 50:
        llm_result = _llm_parse(text, llm_fn)
        if llm_result:
            # Merge: LLM fills fields that regex/spaCy missed
            if not parsed["summary"] and llm_result.get("summary"):
                parsed["summary"] = llm_result["summary"]
                confidence["summary"] = "low"

            if not parsed["education"] and llm_result.get("education"):
                parsed["education"] = llm_result["education"]
                confidence["education"] = "low"

            if not parsed["experience"] and llm_result.get("experience"):
                parsed["experience"] = llm_result["experience"]
                confidence["experience"] = "low"

            if not parsed["projects"] and llm_result.get("projects"):
                parsed["projects"] = llm_result["projects"]
                confidence["projects"] = "low"

            if not contact["name"] and llm_result.get("contact", {}).get("name"):
                parsed["contact"]["name"] = llm_result["contact"]["name"]
                confidence["name"] = "low"

            if not parsed["skills"] and llm_result.get("skills"):
                parsed["skills"] = llm_result["skills"]
                confidence["skills"] = "low"

    # ── Overall confidence score ──────────────────────────────────────────────
    weights = {"high": 1.0, "medium": 0.6, "low": 0.3}
    conf_values = [weights.get(v, 0.3) for v in confidence.values()]
    overall = round(sum(conf_values) / len(conf_values) * 100, 1) if conf_values else 0

    _, sections_found = is_resume(text)

    return {
        "parsed":          parsed,
        "confidence":      {"overall": overall, "perField": confidence},
        "sections_found":  sections_found,
    }


def _llm_parse(text: str, llm_fn) -> dict | None:
    """Call LLM to extract structured resume data. Returns None on failure."""
    prompt = f"""Extract structured information from this resume text and return ONLY valid JSON.

Resume text (first 3000 chars):
---
{text[:3000]}
---

Return JSON exactly matching this schema (use empty string or [] for missing fields):
{{
  "contact": {{"name": "", "email": "", "phone": "", "location": "", "linkedin": "", "github": "", "portfolio": ""}},
  "summary": "",
  "education": [{{"institution": "", "degree": "", "field": "", "year": 0, "cgpa": 0}}],
  "skills": [{{"name": "", "category": "language|framework|tool|soft|other", "level": ""}}],
  "experience": [{{"title": "", "company": "", "startDate": "", "endDate": "", "isCurrent": false, "description": "", "tech": []}}],
  "projects": [{{"name": "", "description": "", "tech": [], "url": "", "github": ""}}],
  "certifications": [{{"name": "", "issuer": "", "date": "", "url": ""}}],
  "achievements": []
}}"""

    try:
        raw = llm_fn(prompt)
        # Strip markdown fences
        cleaned = re.sub(r"^```(?:json)?\n?", "", raw.strip(), flags=re.MULTILINE)
        cleaned = re.sub(r"\n?```$", "", cleaned.strip(), flags=re.MULTILINE)
        return json.loads(cleaned)
    except Exception as e:
        logger.warning(f"LLM resume parse failed: {e}")
        return None
