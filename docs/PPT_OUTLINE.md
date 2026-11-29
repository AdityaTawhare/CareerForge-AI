# CareerForge AI — Presentation Outline (PPT)

> **Event:** B.E. Final Year Project Presentation  
> **Slides:** 15 slides | ~20 minutes + Q&A  
> **Team:** Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode  
> **Guide:** Prof. Arunadevi Khaple | Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune

---

## Slide 1 — Title Slide
- **Title:** CareerForge AI: A Closed-Loop, Company-Specific Placement Readiness and Multi-Modal Mock Interview System
- **Authors:** Abhishek Vishwas Darade, Aditya Ramdas Tawhare, Atharv Uttreshwar Bobe, Bargali Laxman Bansode
- **Guide:** Prof. Arunadevi Khaple | Zeal College of Engineering and Research, Pune

---

## Slide 2 — Problem Statement
- Generic placement prep fails to align with company-specific interview rounds
- Resume tools, practice portals, and mock interviews exist as disconnected silos
- Pure keyword/exact matching misses semantic synonyms (`Postgres` ↔ `SQL`, `k8s` ↔ `Kubernetes`)
- One-time mock scores offer no structured remediation roadmap or proof of improvement

---

## Slide 3 — Proposed Solution Overview
1. **Company-Specific Target:** Curated Company DNA catalog (32 companies) + AI JD parser
2. **Closed-Loop Workflow:** Resume → Gap Analysis → Roadmap 1 → Mock 1 → Roadmap 2 → Mock 2 → Readiness
3. **Hybrid Semantic Matching:** Curated `SKILL_ALIASES` + Sentence-BERT (`all-MiniLM-L6-v2`)
4. **Privacy-First Indicators:** Browser Web Speech API & local camera preview (no server video/audio storage)
5. **Resilient Architecture:** Multi-LLM failover + Demo Mode fixtures on free-tier hosting

---

## Slide 4 — System Architecture (5-Tier)
- **Tier 1 (Vercel):** React 18 + Vite + TypeScript + Zustand + `ServiceWakeup` cold-start UX
- **Tier 2 (Render Free, Port 5000):** Node.js 20 + Express + JWT RBAC + 13-state `Journey` engine
- **Tier 3 (HF Spaces Docker, Port 7860):** Python FastAPI + `all-MiniLM-L6-v2` + PyMuPDF/pdfplumber
- **Tier 4 (LLM Gateway):** Gemini → Groq → OpenRouter → Ollama → Demo Mode fixtures (16 keys)
- **Tier 5 (MongoDB Atlas M0):** 26 indexed Mongoose collections

---

## Slide 5 — Hybrid Skill Gap Analysis & Ablation Study
- **Pipeline:** Case normalization → `SKILL_ALIASES` / `TAXONOMY_MAP` canonical mapping → SBERT semantic rescue
- **Ablation Study ($n = 20$ pairs):**
  - Exact matching: MAE = `38.85` pts (`Acc@10 = 15.0%`)
  - SBERT only: MAE = `10.20` pts (`Acc@10 = 60.0%`)
  - Alias rules only: MAE = `8.80` pts (`Acc@10 = 75.0%`)
  - **Full Hybrid (Rules + SBERT):** **MAE = `8.47` pts (`Acc@10 = 85.0%`)**

---

## Slide 6 — Resume Parser & ATS Sanity Check
- **Parser ($n = 30$ resumes, offline deterministic):**
  - Email / Phone / CGPA / `is_resume`: **100.0%** | Name: **96.7%** | Sections F1: **1.000**
  - Skills (regex stage): P = `0.5664`, R = `0.9045`, F1 = **`0.6922`** | Mean Latency: `799.5 ms`
- **ATS Sanity Check ($n = 20$ expert ratings):**
  - **Pearson $r = 0.9640$**, **Spearman $\rho = 0.9602$**, MAE = `8.50 pts` (+7.30 upward bias)

---

## Slide 7 — JD Intelligence & Multi-Modal Mock Room
- **JD Extraction ($n = 20$ JDs):** All Skills F1 = **`0.9203`**, Must-Have F1 = **`0.9113`**, Nice-to-Have F1 = **`0.9168`**
- **Mock Room:**
  - 60% curated question bank + 40% AI-generated (plus Project Grill mode)
  - Optional browser STT (`SpeechRecognition`) + TTS (`speechSynthesis`) + WPM & filler tracking
  - Clear privacy badges & consent toggles before session start

---

## Slide 8 — Interview Scoring Agreement ($n = 30 \times 5 = 150$ pairs)
- **Offline Deterministic Fallback Evaluator vs. Human Avg:**
  - Weighted Cohen's $\kappa$: **`0.3403` (Fair)** | Pearson $r$: **`0.6002`** | MAE: `1.23 / 10`
  - Best dimensions: `confidence` ($w\kappa = 0.4690$), `relevance` ($w\kappa = 0.4406$)
  - Human Inter-Rater Baseline: Weighted $\kappa = 0.7339$ (Substantial)
- Highlights why live LLM grading is primary and fallback is emergency-only

---

## Slide 9 — Closed-Loop Demo Trajectory (`demo@careerforge.ai`)
- Pre-seeded closed-loop trajectory for Aarav Kulkarni targeting **TCS Digital**:
  - **Gap Report:** `72%` initial match (SQL, Java gaps flagged) → Roadmap 1 (`75%` complete)
  - **Mock 1 (Baseline):** `5.9 / 10` (`168 WPM`, `9` fillers)
  - **Roadmap 2 (Improvement Loop):** `100%` complete
  - **Mock 2 (Remedial):** **`7.9 / 10`** (`136 WPM`, `2` fillers) → **+2.0 pt improvement**

---

## Slide 10 — Explainable Career Readiness Score (CRS)
- **Formula (`readinessService.js`):**
  $$\text{CRS} = (0.20 \cdot \text{resumeMatch} + 0.35 \cdot \text{technical} + 0.20 \cdot \text{aptitude} + 0.10 \cdot \text{hr} + 0.15 \cdot \text{projects}) \times 10$$
- **Rule:** `READY` iff $\text{CRS} \ge 75$ and every round $\ge 60$
- **Demo Student (`demo-readiness-report.json`):** `7.8×2 + 8.0×3.5 + 7.6×2 + 7.8×1 + 8.5×1.5` = **`79 / 100 READY`**

---

## Slide 11 — Pilot Usability Study ($n = 20$ SUS, $n = 12$ Roadmap)
- **Brooke (1996) SUS Score:** **`78.62 / 100`** — **Bangor Grade B (Good)** (Threshold: 68.0)
- **Roadmap Usefulness:** **`4.23 / 5.00`**
  - Relevance: `4.42`, Resource Quality: `4.33`, Completeness: `4.08`, Feasibility: `4.08`
- **Qualitative Feedback:** Company DNA clarity & closed-loop Roadmap 2 praised; scanned PDFs & mobile coding noted

---

## Slide 12 — Latency & Quality Verification
- **In-process FastAPI Latency (`eval_latency.py`):**
  - `GET /health`: $p50 = \mathbf{3.54}$ ms, $p95 = 5.52$ ms (`0%` err)
  - `POST /gap/analyze` ($c=1$): $p50 = \mathbf{9.03}$ ms, $p95 = 10.55$ ms
  - `POST /gap/analyze` ($c=20$, 160 reqs): $p50 = \mathbf{153.11}$ ms, $p95 = 197.41$ ms (**`0.0%` err**)
- **Automated Tests:** Jest **41/41**, Vitest **18/18**, Phase 19 Pytest **12/12**, Resume Parser Pytest **30/30**

---

## Slide 13 — Research Comparison Matrix
| Capability | Behera (2026) | Nayak (2025) | Nandi (2025) | **CareerForge AI** |
|---|---|---|---|---|
| Hybrid Alias + SBERT Matching | ❌ | ❌ | Partial | ✅ (85% Acc@10) |
| Company DNA Knowledge Base | ❌ | ❌ | ❌ | ✅ (32 Companies) |
| Two-Roadmap Closed Loop | ❌ | ❌ | ❌ | ✅ |
| Privacy-First Browser Voice | ❌ | ❌ | ❌ | ✅ |
| Explainable CRS Formula | ❌ | ❌ | ❌ | ✅ |

---

## Slide 14 — Limitations & Future Work
- **Limitations:** Regex skills precision (`0.5664` offline); offline mock depth heuristic (`-0.052` $\kappa$); ATS `+7.30` pt upward bias; single-institution pilot study ($n=20$); free-tier cold starts (15–30s)
- **Future Work:** Multi-institution longitudinal placement RCT, multilingual SBERT, fine-tuned private interview evaluator, contextual-bandit adaptive question routing

---

## Slide 15 — Live Demo & Closing
- **Demo Credentials:** `demo@careerforge.ai` / `Demo1234!`
- **GitHub Repository:** `https://github.com/AdityaTawhare/CareerForge-AI`
- **Takeaway:** *"ATS Pearson r = 0.964, Hybrid Gap Acc@10 = 85%, Interview wκ = 0.340, SUS = 78.62/100 (Grade B)"*
