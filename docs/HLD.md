# CareerForge AI — High-Level Design (HLD)

> **Version:** 1.0 | **Date:** November 2026  
> **Document ID:** CF-HLD-2026-001

---

## 1. System Overview

CareerForge AI is a 5-tier web application providing an intelligent, closed-loop placement readiness platform for undergraduate engineering students. The system integrates semantic NLP, LLM orchestration, and browser-side media processing across a microservices-inspired architecture.

---

## 2. Architecture Diagram (5-Tier)

```mermaid
flowchart TD
    subgraph Tier1["Tier 1 — Presentation (Vercel)"]
        React["React 18 + Vite + TypeScript"]
        Router["React Router v6"]
        State["Zustand State Management"]
        UI["Tailwind CSS + Radix UI"]
        WSA["Web Speech API (Browser)"]
        MP["MediaPipe Face (Browser)"]
    end

    subgraph Tier2["Tier 2 — API Gateway (Render)"]
        Express["Node.js 20 + Express"]
        JWT["JWT Auth Middleware"]
        RBAC["RBAC authorize()"]
        Journey["13-State Journey Engine"]
        LLMGateway["LLM Gateway\n(Gemini → Groq → Demo)"]
        Helmet["Helmet.js Security Headers"]
    end

    subgraph Tier3["Tier 3 — AI Microservice (HF Spaces)"]
        FastAPI["Python 3.11 FastAPI"]
        Parser["PyMuPDF + spaCy NER"]
        SBERT["Sentence-BERT\nall-MiniLM-L6-v2"]
        Gap["Gap Analysis Engine"]
        ATS["ATS Scoring Engine"]
    end

    subgraph Tier4["Tier 4 — LLM Providers"]
        Gemini["Google Gemini 2.5 Flash\n(Primary)"]
        Groq["Groq LLaMA 3 70B\n(Fallback)"]
        Fixtures["Demo Fixtures JSON\n(Final Fallback)"]
    end

    subgraph Tier5["Tier 5 — Persistence (MongoDB Atlas)"]
        MongoDB[("MongoDB Atlas M0\n26 Collections")]
        VSearch["Atlas Vector Search\n(SBERT Embeddings)"]
    end

    React -->|"fetch /api/* (HTTPS)"| Express
    Express -->|"HTTP /parse /analyze /gap"| FastAPI
    Express --> LLMGateway
    LLMGateway --> Gemini
    LLMGateway -->|"fallback"| Groq
    LLMGateway -->|"quota exhausted"| Fixtures
    Express -->|"mongoose ODM"| MongoDB
    FastAPI --> Parser
    FastAPI --> SBERT
    FastAPI --> Gap
    FastAPI --> ATS
    MongoDB --> VSearch
    WSA -->|"local only"| React
    MP -->|"local only"| React
```

---

## 3. Component Descriptions

### 3.1 Presentation Tier (Vercel)

| Component | Technology | Responsibility |
|-----------|-----------|---------------|
| React App | React 18 + Vite | SPA rendering, routing |
| State Management | Zustand | Global auth, journey, UI state |
| UI Library | Tailwind CSS + Radix UI | Accessible component library |
| Web Speech API | Browser native | Real-time speech transcription (local) |
| MediaPipe | Browser WASM | Eye-contact detection (local) |
| Service Wakeup | Custom component | Cold-start detection banner |

**Key Pages (Client Routes):**
- `/login`, `/signup`, `/onboarding` — Authentication & onboarding wizard
- `/app/dashboard` — Journey progress overview
- `/app/resume/*` — Upload, builder, ATS analysis
- `/app/profile`, `/app/profile/passport` — Profile & Skill Passport
- `/app/target/*` — Company DNA catalog, JD intelligence
- `/app/gap/*` — Gap report, readiness summary
- `/app/roadmap/*` — Roadmap & Learning Hub
- `/app/mock/*` — Mock setup, interview room, feedback
- `/app/analytics`, `/app/improvement/*` — Performance analytics & Improvement Roadmap 2
- `/app/readiness`, `/app/readiness/plan` — Final CRS readiness & prep plan
- `/app/tracker` — Kanban job tracker
- `/app/coach` — AI conversational assistant
- `/mentor`, `/admin`, `/app/evaluation` — Mentor, Admin, and Phase 19 Evaluation dashboards

### 3.2 API Gateway Tier (Render)

| Component | Technology | Responsibility |
|-----------|-----------|---------------|
| Express Server | Node.js 20 + Express | REST API, middleware, routing (Port 5000) |
| Auth Middleware | JWT + bcryptjs | Token validation, RBAC |
| Journey Engine | Mongoose model | 13-state progression (`ACCOUNT_CREATED` → `READY_TO_APPLY`) |
| LLM Gateway | `server/src/llm/gateway.js` | Multi-provider routing, PII masking, SHA-256 cache, Demo Mode |
| Error Handler | Express middleware | Zod validation errors, 4xx/5xx formatting |
| Mongoose ODM | Mongoose 8 | MongoDB schema models (26 collections) |

**Mounted Route Modules (`server/src/index.js`):**
```
/api/auth          — signup, login, refresh, me, privacy
/api/resumes       — upload, parse, analyze, builder
/api/skills        — taxonomy & search
/api/profiles      — student profile CRUD
/api/companies     — Company DNA catalog, rounds, AI draft
/api/jd            — parse, save, list JD requirements
/api/gap           — SBERT/alias gap analysis & readiness report
/api/roadmaps      — Roadmap 1 & 2 generation, tasks, dependency graph
/api/practice      — quizzes, code runner, flashcards
/api/mocks         — session setup, start, answer, complete, metrics, history
/api/analytics     — performance dashboard, weaknesses, comparison, improvement loop
/api/readiness     — CRS assessment, final prep, override, cover letter
/api/tracker       — Kanban job application CRUD
/api/coach         — RAG conversational coach threads
/api/notifications — in-app notifications
/api/mentor        — mentee overview & mentor notes
/api/admin         — cohort analytics, Phase 19 evaluation, role management
/api/passport      — skill passport shareable summary
/api/docs          — Swagger UI API documentation
/api/health        — service & DB health check
```

### 3.3 AI Microservice (Hugging Face Spaces)

| Component | Technology | Responsibility |
|-----------|-----------|---------------|
| FastAPI | Python 3.11 + Uvicorn | REST API (`:7860` Docker / `:8000` dev) |
| PyMuPDF / pdfplumber | `pymupdf`, `pdfplumber` | PDF text extraction |
| python-docx | `python-docx` | DOCX text extraction |
| Optional NER | `spaCy` (`en_core_web_sm` if installed) | Optional NER with regex heuristic fallback |
| Sentence-BERT | `sentence-transformers` (`all-MiniLM-L6-v2`) | 384-dim semantic embeddings |
| Gap Engine | `app/services/gap_analyzer.py` | Taxonomy + `SKILL_ALIASES` + SBERT rescue |
| ATS Engine | `app/services/ats_scorer.py` | 5-section 100-pt rubric (Format, Keywords, Impact, Clarity, Completeness) |
| Speech Engine | `app/routers/speech.py` | Groq Whisper transcription + local WPM/filler/confidence indicators |

### 3.4 LLM Gateway

```mermaid
flowchart LR
    Call["callLLM / generate\n(prompt, type)"]
    PIIMask["PII Masking\n(names, emails, phones)"]
    Cache{"Cache hit?"}
    CacheReturn["Return cached response"]
    DemoCheck{"Demo Mode?"}
    DemoResp["Demo Fixture\nResponse"]
    P1["Gemini 2.5 Flash\n(Primary)"]
    P1OK{"OK?"}
    P2["Groq LLaMA 3 70B\n(Fallback)"]
    P2OK{"OK?"}
    FallbackDemo["Demo Fixture\n(Emergency)"]
    Validate["Schema Validation\n(Zod)"]
    CacheStore["Store in LLMCache"]
    Return["Return to caller"]

    Call --> PIIMask --> Cache
    Cache -->|hit| CacheReturn
    Cache -->|miss| DemoCheck
    DemoCheck -->|yes| DemoResp
    DemoCheck -->|no| P1
    P1 --> P1OK
    P1OK -->|yes| Validate
    P1OK -->|no| P2
    P2 --> P2OK
    P2OK -->|yes| Validate
    P2OK -->|no| FallbackDemo
    Validate --> CacheStore --> Return
```

### 3.5 Persistence Tier (MongoDB Atlas)

26 Mongoose collections organized by domain:

| Domain | Collections |
|--------|-------------|
| Identity | User, Profile, AuditLog |
| Journey | Journey |
| Resume | Resume |
| Company | Company, CompanyRound, JobDescription |
| Gap | GapReport |
| Roadmap | Roadmap, RoadmapTask, Resource |
| Mock | MockSession, MockAnswer, Evaluation, Metric |
| Readiness | ReadinessReport |
| Jobs | Application |
| Coach | CoachThread |
| Questions | Question, Attempt |
| Platform | Notification, LLMCache, FeedbackVote, QuotaUsage, SkillsTaxonomy |

---

## 4. Data Flow Diagrams

### 4.1 Resume Analysis Flow

```mermaid
flowchart LR
    Student["Student\nUploads PDF"] -->|"POST /api/resume/upload"| NodeAPI["Node.js API"]
    NodeAPI -->|"multipart POST /parse/resume"| PythonAI["Python AI Service"]
    PythonAI -->|"PyMuPDF extract"| TextExtract["Raw Text"]
    TextExtract -->|"spaCy NER"| Entities["Name, Org, Location"]
    TextExtract -->|"Regex patterns"| Fields["Email, Phone, CGPA"]
    TextExtract -->|"Section parser"| Skills["Skills, Projects, Edu"]
    Entities --> Parsed["ParsedResume JSON"]
    Fields --> Parsed
    Skills --> Parsed
    Parsed -->|"ATS scoring"| ATS["ATS Score 0-100"]
    ATS -->|"Response"| NodeAPI
    NodeAPI -->|"Save Resume model"| MongoDB[("MongoDB")]
    NodeAPI -->|"Response"| Student
```

### 4.2 Gap Analysis Flow

```mermaid
flowchart LR
    Student["Student\nRequests Gap"] -->|"POST /api/gap/analyze"| NodeAPI["Node.js API"]
    NodeAPI -->|"Fetch Resume + JD"| MongoDB[("MongoDB")]
    MongoDB --> NodeAPI
    NodeAPI -->|"POST /gap/analyze\n(resume_skills, jd_requirements)"| PythonAI["Python AI Service"]
    PythonAI -->|"SBERT encode\nresume skills"| RVec["Resume Vectors\n384-dim"]
    PythonAI -->|"SBERT encode\nJD requirements"| JVec["JD Vectors\n384-dim"]
    RVec -->|"Cosine similarity"| Scores["Skill Match Scores"]
    JVec --> Scores
    Scores -->|"Threshold + alias"| GapResult["Gap Report:\nMatched / Missing / Weak"]
    GapResult -->|"Response"| NodeAPI
    NodeAPI -->|"Save GapReport model"| MongoDB
    NodeAPI -->|"Response"| Student
```

### 4.3 Mock Interview Flow

```mermaid
sequenceDiagram
    participant Student
    participant React
    participant NodeAPI
    participant LLMGateway
    participant Browser

    Student->>React: Start Mock Session
    React->>NodeAPI: POST /api/mock/session/start
    NodeAPI->>LLMGateway: generate(interview_questions, company+round)
    LLMGateway-->>NodeAPI: 5-10 questions JSON
    NodeAPI-->>React: Session ID + Questions
    
    loop For each question
        React->>Student: Show question
        Student->>Browser: Speak answer (Web Speech API)
        Browser->>React: Transcript (local only)
        Student->>React: Submit typed/transcribed answer
        React->>NodeAPI: POST /api/mock/answer
        NodeAPI-->>React: Saved
    end
    
    Student->>React: Submit session
    React->>NodeAPI: POST /api/mock/session/submit
    NodeAPI->>LLMGateway: evaluate(answers, rubric)
    LLMGateway-->>NodeAPI: Rubric scores JSON
    NodeAPI-->>React: Evaluation + Score
    React->>Student: Show results (0-10)
```

---

## 5. Deployment Architecture

```mermaid
flowchart TD
    subgraph Internet
        DNS_Vercel["careerforge-ai.vercel.app"]
        DNS_Render["careerforge-api.onrender.com"]
        DNS_HF["huggingface.co/spaces/..."]
    end

    subgraph Vercel["Vercel CDN"]
        Static["React Static Assets\n(HTML, JS, CSS)"]
        Rewrite["vercel.json Rewrites\n/api/* → Render"]
    end

    subgraph Render["Render Free (Node.js)"]
        NodeServer["Node.js Express Server\nPort 5000"]
        EnvRender[".env (Render Dashboard):\nMONGODB_URI, JWT_ACCESS_SECRET\nJWT_REFRESH_SECRET, CLIENT_URL\nAI_SERVICE_URL, LLM Keys"]
    end

    subgraph HFSpaces["Hugging Face Spaces (Docker)"]
        Python["FastAPI Uvicorn\nPort 7860"]
        Models["SBERT all-MiniLM-L6-v2\nPyMuPDF + pdfplumber"]
    end

    subgraph Atlas["MongoDB Atlas M0"]
        Cluster["3-node replica set\n512 MB free tier"]
    end

    Browser["User Browser"] --> DNS_Vercel
    DNS_Vercel --> Static
    Static --> Rewrite
    Rewrite -->|"HTTPS"| DNS_Render
    DNS_Render --> NodeServer
    NodeServer --> DNS_HF
    DNS_HF --> Python
    Python --> Models
    NodeServer --> Cluster
```

---

## 6. Security Architecture

```mermaid
flowchart LR
    Request["HTTP Request"] --> Helmet["Helmet.js\nSecurity Headers"]
    Helmet --> CORS["CORS Check\n(known origins only)"]
    CORS --> JWT["JWT Verify\n(HS256)"]
    JWT --> RBAC["RBAC authorize()\n(role check)"]
    RBAC --> Zod["Zod Schema\nValidation"]
    Zod --> Handler["Route Handler"]
    Handler --> PII["PII Masker\n(logs)"]
    PII --> Response["HTTP Response"]
```

---

## 7. Scalability Considerations

| Concern | Current Solution | Future Path |
|---------|-----------------|-------------|
| API Stateless | JWT tokens (no server session) | Horizontal scaling with load balancer |
| Database | MongoDB Atlas M0 | Upgrade to M10+ for production |
| LLM Rate Limits | Multi-provider failover + caching | Dedicated API key pool |
| AI Service Cold Start | HF Spaces Docker + cold start banner | Render paid tier / Railway |
| File Storage | In-memory parsing (no file saved) | S3 for resume archival |

---

*Authors: Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode*  
*Guide: Prof. Arunadevi Khaple | Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune*

