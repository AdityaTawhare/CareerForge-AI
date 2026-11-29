# CareerForge AI

> **A Closed-Loop, Company-Specific Placement Readiness and Multi-Modal Mock Interview Platform using Semantic Embeddings and LLMs**

Built by final-year Computer Engineering students at **Zeal College of Engineering and Research, Pune** under the guidance of **Prof. Arunadevi Khaple**.

---

## Key Features

- **13-State Deterministic Student Journey:** Guides candidates step-by-step from onboarding (`ACCOUNT_CREATED`) through resume parsing, target selection, skill-gap analysis, diagnostic roadmap (`Roadmap 1`), baseline & remedial mock interviews (`Mock 1` → `Roadmap 2` → `Mock 2`), and final readiness verification (`FINAL_PREP` → `READY_TO_APPLY`).
- **Resume Parser & ATS Scorer:** Extracts contact details, CGPA, skills, and sections from PDF/DOCX (`PyMuPDF` + `pdfplumber` + `python-docx` + regex heuristics + optional NER/LLM enrichment) and evaluates 5-section ATS compliance (`Format`, `Keywords`, `Impact`, `Clarity`, `Completeness`).
- **Company DNA & JD Intelligence:** 32 seeded companies (`TCS`, `Infosys`, `Capgemini`, etc.) with round-wise difficulty, topics, eligibility criteria, and AI JD skill extraction.
- **Hybrid Semantic Gap Analysis:** Combines curated domain alias normalization (`SKILL_ALIASES` / `TAXONOMY_MAP`) with Sentence-BERT (`all-MiniLM-L6-v2`) embeddings for round-wise gap reports and skill passports.
- **Closed-Loop Roadmaps & Learning Hub:** Generates personalized diagnostic (`Roadmap 1`) and remedial (`Roadmap 2`, 4 adaptation strategies) plans paired with timed quizzes, Monaco code practice, and spaced-repetition flashcards.
- **Privacy-First Multi-Modal Mock Interviews:** AI-orchestrated Technical, Aptitude, HR, and Project-Grill sessions with browser-side Web Speech API (`SpeechRecognition`), TTS (`speechSynthesis`), WPM/filler indicators, and local camera preview (no raw audio/video stored server-side).
- **Explainable Career Readiness Score (CRS):** Transparent composite score combining Resume Match (20%), Technical (35%), Aptitude (20%), HR (10%), and Projects (15%) (`READY ≥ 75`, every round `≥ 60`).
- **AI Coach, Job Tracker & Dashboards:** Context-aware coaching assistant, 7-column Kanban job tracker, GDPR-style Privacy Center (data export + cascade delete), Mentor dashboard, Admin cohort analytics, and Phase 19 Evaluation Dashboard (`/app/evaluation`).
- **Demo Mode & Cold-Start Resilience:** Pre-seeded demo student journey (`npm run seed:demo`), 16 cached LLM fixtures (`llm-fixtures.json`), multi-provider failover (`Gemini → Groq → OpenRouter → Ollama → Demo Fallback`), and automatic `/api/health` cold-start banner (`ServiceWakeup`).

---

## System Architecture

```mermaid
flowchart LR
    User["Student / Mentor / Admin"] --> Client["Frontend SPA\nReact 18 + Vite + TypeScript\n(Vercel)"]
    Client -->|"/api/* HTTPS + JWT"| Server["Backend API Gateway\nNode.js 20 + Express (:5000)\n(Render Free)"]
    Server -->|"HTTP /parse /analyze /gap /speech"| AI["Python AI Microservice\nFastAPI + SBERT + PyMuPDF (:7860)\n(Hugging Face Spaces Docker)"]
    Server -->|"Mongoose ODM (26 models)"| DB[("MongoDB Atlas M0")]
    Server -->|"Failover + Circuit Breaker + PII Mask"| LLM["LLM Gateway\nGemini → Groq → OpenRouter → Ollama → Demo"]
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 5, TypeScript, Zustand, React Router v6, Recharts, ReactFlow, Lucide React |
| **Backend API** | Node.js 20, Express 4, Mongoose 8, Zod, JWT + bcryptjs, Helmet, Pino, Swagger UI |
| **AI Microservice** | Python 3.11+, FastAPI, Uvicorn, Sentence-BERT (`all-MiniLM-L6-v2`), CPU PyTorch, PyMuPDF, pdfplumber, python-docx |
| **Database** | MongoDB Atlas M0 (26 collections) |
| **LLM Failover** | Google Gemini → Groq → OpenRouter → Ollama → Cached Demo Fixtures (`llm-fixtures.json`) |
| **Deployment Configs** | `vercel.json` (Client), `render.yaml` (Node API), `ai-service/Dockerfile` (HF Spaces) |

---

## Empirical Evaluation Highlights (Phase 19)

| Benchmark | Dataset | Result |
|---|---|---|
| **Resume Parser (`use_llm_fallback=False`)** | 30 labeled resumes | Name **96.7%**, Email/Phone/CGPA **100%**, Sections F1 **1.000**, Skills F1 **0.6922** (`P=0.5664`, `R=0.9045`) |
| **JD Skill Extraction** | 20 labeled JDs | All F1 **0.9203**, Must-Have F1 **0.9113**, Nice-to-Have F1 **0.9168** |
| **ATS Score Agreement** | 20 expert ratings | Pearson $r = \mathbf{0.9640}$, Spearman $\rho = \mathbf{0.9602}$, MAE **8.50 pts** (`+7.30` upward bias) |
| **Skill Matching Ablation** | 20 Resume–JD pairs | Exact MAE `38.85` → Alias `8.80` → **Full Hybrid (Aliases + SBERT) MAE `8.47` (`Acc@10 = 85.0%`)** |
| **Interview Scoring Agreement** | 30 answers × 5 dims (150 pairs) | Offline fallback $w\kappa = \mathbf{0.3403}$ (Fair, $r=0.6002$); Human baseline $w\kappa = 0.7339$ |
| **Pilot Usability (Brooke SUS)** | 20 SUS / 12 Roadmap raters | Mean SUS **78.62 / 100** (Grade B — Good); Roadmap Usefulness **4.23 / 5.00** |
| **API Latency (FastAPI ASGI)** | Warm in-process benchmark | `/health` p50 **3.54 ms**, `/gap/analyze` p50 **9.03 ms** ($c=1$) → **153.11 ms** ($c=20$, **0% error**) |

See [docs/EVALUATION.md](docs/EVALUATION.md) and [docs/LIMITATIONS.md](docs/LIMITATIONS.md) for full reproducibility commands and candid constraints.

---

## Demo Account & Instant Preview

A complete idempotent demo student profile targeting **TCS Digital** (`FINAL_PREP` state, ATS `78/100`, Gap Match `72%`, Mock 1 `5.9/10` → Mock 2 `7.9/10`, Final Readiness `79/100 READY`) can be seeded via:

```powershell
cd "f:\CareerForge AI\server"
npm run seed:demo
```

- **Login Credentials:** `demo@careerforge.ai` / `Demo1234!`
- On `/login`, click **"Fill Demo Student Credentials (demo@careerforge.ai)"** to autofill immediately.
- Set `DEMO_MODE=true` (or `ALLOW_DEMO_FALLBACK=true`) in `server/.env` to serve the 16 pre-built JSON fixtures in `server/data/demo-fixtures/llm-fixtures.json` even without live LLM quotas.

---

## Local Setup (Windows PowerShell)

### Prerequisites
- **Node.js** v18+ ([nodejs.org](https://nodejs.org))
- **Python** 3.10–3.12 recommended (`py --list`)
- **Git** ([git-scm.com](https://git-scm.com))
- **MongoDB Atlas M0** connection URI ([mongodb.com/atlas](https://mongodb.com/atlas))

### 1. Clone the repository

```powershell
git clone https://github.com/AdityaTawhare/CareerForge-AI.git
cd CareerForge-AI
```

### 2. Configure environment files

```powershell
copy server\.env.example server\.env
copy client\.env.example client\.env
copy ai-service\.env.example ai-service\.env
```

Edit `server/.env` and set `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL=http://localhost:5173`, `AI_SERVICE_URL=http://localhost:8000`, and optional API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`) or `DEMO_MODE=true`.

### 3. Install & start Node Server (`:5000`)

```powershell
cd server
npm install
npm run seed:skills
npm run seed:companies
npm run seed:questions
npm run seed:resources
npm run seed:demo
npm run dev
```

### 4. Install & start React Client (`:5173`)

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

### 5. Set up & start Python AI Service (`:8000`)

In a third terminal:

```powershell
cd ai-service
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 6. Verify Health & API Docs
- **Client SPA:** `http://localhost:5173`
- **Server Health:** `http://localhost:5000/api/health`
- **Swagger API Docs:** `http://localhost:5000/api/docs`
- **AI Service Health:** `http://localhost:8000/health`

---

## Cloud Deployment Blueprints (Free Tier)

| Service | Platform | Config File | Key Environment Variables |
|---|---|---|---|
| **Frontend** | Vercel | [`vercel.json`](vercel.json) | Rewrites `/api/*` → Render backend URL and SPA fallback |
| **Backend API** | Render Free | [`render.yaml`](render.yaml) | `NODE_ENV=production`, `PORT=5000`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, `AI_SERVICE_URL`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `DEMO_MODE` |
| **AI Microservice** | Hugging Face Spaces (Docker) | [`ai-service/Dockerfile`](ai-service/Dockerfile) | `APP_ENV=production`, `APP_PORT=7860`, `SERVER_URL`, optional `GROQ_API_KEY` |
| **Database** | MongoDB Atlas M0 | — | Network Access allowlist for Render & HF Spaces egress |

> **Deployed URLs:** Connect the GitHub repo on Vercel, Render Blueprints, and Hugging Face Spaces Docker to populate live public URLs.

---

## Project Structure

```
CareerForge AI/
├─ client/                 # React 18 + Vite + TypeScript frontend
├─ server/                 # Node.js + Express backend (26 Mongoose models, LLM Gateway)
├─ ai-service/             # Python FastAPI service + 7 reproducible Phase 19 eval pipelines
├─ data/demo-fixtures/     # 9 seeded student/company/mock/readiness JSON fixtures
├─ docs/                   # Academic docs, architecture, evaluation, user manual, viva QA
├─ e2e/                    # Playwright end-to-end specs
├─ render.yaml             # Render Blueprint for Node API
└─ vercel.json             # Vercel SPA + API proxy config
```

---

## Team & Academic Supervision

**Department of Computer Engineering — Zeal College of Engineering and Research, Pune**

| Name | Focus Area |
|---|---|
| **Abhishek Vishwas Darade** | Full-Stack Engineering & Frontend UI |
| **Aditya Ramdas Tawhare** | Backend Architecture, APIs & DevOps |
| **Atharv Uttreshwar Bobe** | AI/NLP Pipelines & Semantic Evaluation |
| **Bargali Laxman Bansode** | Mock Interview Engine, Voice Analytics & QA |

**Project Guide:** Prof. Arunadevi Khaple

---

## Documentation Index

- **Product & Usage:** [User Manual](docs/USER_MANUAL.md) · [3-Minute Demo Script](docs/DEMO_SCRIPT.md) · [Viva Q&A](docs/VIVA_QA.md)
- **Architecture & Requirements:** [SRS](docs/SRS.md) · [High-Level Design (HLD)](docs/HLD.md) · [Low-Level Design (LLD)](docs/LLD.md) · [ER Diagram](docs/ER_DIAGRAM.md)
- **Research & Verification:** [IEEE Paper](docs/IEEE_PAPER.md) · [PPT Outline](docs/PPT_OUTLINE.md) · [Evaluation Report](docs/EVALUATION.md) · [Test Report](docs/TEST_REPORT.md) · [Security Checklist](docs/SECURITY_CHECKLIST.md) · [Limitations](docs/LIMITATIONS.md)
- **Planning Logs:** [Phases Overview](docs/PHASES.md) · [Progress Log](docs/PROGRESS.md) · [Project Plan](docs/PROJECT_PLAN.md)

---

## License

MIT
