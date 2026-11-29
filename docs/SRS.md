# CareerForge AI — Software Requirements Specification (SRS)

> **Version:** 1.0 | **Date:** November 2026 | **Status:** Final  
> **Standard:** IEEE Std 830-1998 (adapted)  
> **Document ID:** CF-SRS-2026-001

---

## 1. Introduction

### 1.1 Purpose
This document specifies the functional and non-functional requirements for **CareerForge AI**, an intelligent, closed-loop placement readiness platform for undergraduate engineering students. It serves as the authoritative reference for the development team, academic guide, and institutional evaluation committee.

### 1.2 Scope
CareerForge AI encompasses:
- An automated resume analysis and ATS scoring engine
- A company-specific JD intelligence and skill gap analysis system
- A two-phase placement roadmap generator with personalized learning tasks
- A multi-modal AI mock interview room (voice + camera, browser-side only)
- A closed-loop performance evaluation and improvement cycle
- An explainable Career Readiness Score (CRS)
- Role-based dashboards for Students, Mentors, and Administrators

### 1.3 Definitions, Acronyms, and Abbreviations

| Term | Definition |
|------|-----------|
| ATS | Applicant Tracking System — automated resume screening software |
| CRS | Career Readiness Score — CareerForge AI's composite readiness metric (0–100) |
| SBERT | Sentence-BERT — sentence-level transformer embedding model |
| JD | Job Description |
| NQT | National Qualifier Test (TCS aptitude round) |
| SUS | System Usability Scale (Brooke, 1996) |
| LLM | Large Language Model (Gemini 2.5 Flash, Groq LLaMA 3 70B) |
| RBAC | Role-Based Access Control |
| PII | Personally Identifiable Information |
| FR | Functional Requirement |
| NFR | Non-Functional Requirement |

### 1.4 References
- IEEE Std 830-1998: Recommended Practice for Software Requirements Specifications
- Phase 19 Evaluation Report (`docs/EVALUATION.md`)
- System Architecture (`docs/HLD.md`, `docs/LLD.md`)
- Limitations Document (`docs/LIMITATIONS.md`)

### 1.5 Overview
Section 2 describes the overall system. Section 3 details functional requirements. Section 4 details non-functional requirements. Section 5 presents use case diagrams.

---

## 2. Overall Description

### 2.1 Product Perspective

CareerForge AI is a web-based SaaS platform deployed on:
- **Frontend:** Vercel (React 18 + Vite + TypeScript)
- **Backend API:** Render (Node.js 20 + Express)
- **AI Microservice:** Hugging Face Spaces (Python 3.11 + FastAPI)
- **Database:** MongoDB Atlas M0

```mermaid
flowchart LR
    Student["👤 Student"] --> React["React 18\nVite + TypeScript\nVercel"]
    Mentor["👨‍🏫 Mentor"] --> React
    Admin["⚙️ Admin"] --> React
    React -->|"REST /api/*"| Node["Node.js Express\nRender Free"]
    Node -->|"HTTP /parse /analyze /gap"| FastAPI["Python FastAPI\nHF Spaces"]
    Node -->|"mongoose"| MongoDB[("MongoDB Atlas\nM0 Free")]
    Node -->|"LLM Gateway"| Gemini["Gemini 2.5 Flash"]
    Node -->|"fallback"| Groq["Groq LLaMA 3 70B"]
    FastAPI --> SBERT["Sentence-BERT\nall-MiniLM-L6-v2"]
    FastAPI --> spaCy["spaCy NER"]
    FastAPI --> PyMuPDF["PyMuPDF Parser"]
```

### 2.2 Product Functions (Summary)

1. User authentication (JWT, RBAC)
2. Resume upload, parsing, and ATS scoring
3. Company selection and JD intelligence
4. Semantic skill gap analysis (SBERT)
5. Two-phase roadmap generation and tracking
6. AI-orchestrated mock interview sessions (5–10 questions)
7. Browser-side speech and gaze analysis (privacy-preserving)
8. Closed-loop performance comparison (Mock 1 vs Mock 2)
9. Career Readiness Score computation
10. Job application tracking
11. AI Coach conversational assistant
12. Mentor and Admin management dashboards
13. GDPR-compliant data export and account deletion

### 2.3 User Classes

| User Class | Description | Access Level |
|------------|-------------|-------------|
| Student | Primary user; undergraduate engineering student | Own data only |
| Mentor | Faculty/Placement officer; reviews mentee data | Read mentee + write notes |
| Admin | Platform administrator; manages users, catalog | Full platform access |
| System (AI) | Automated LLM + SBERT inference | Internal APIs only |

### 2.4 Operating Environment
- **Browser Support:** Chrome 120+, Firefox 120+, Edge 120+
- **Network:** Minimum 1 Mbps for API calls; camera/mic optional
- **Mobile:** Responsive layout; camera/mic features require desktop/tablet
- **Server OS:** Linux (Render/HF Spaces); Node.js 20 LTS; Python 3.11

### 2.5 Design and Implementation Constraints
- Free-tier hosting limits: Render 512 MB RAM, MongoDB Atlas M0 512 MB, Groq/Gemini rate limits
- No audio/video storage on servers (privacy constraint)
- LLM responses must be validated against JSON schema before use
- All AI fallback must use pre-generated demo fixtures

### 2.6 Assumptions and Dependencies
- Students have internet access and a modern browser
- Resume files are text-based PDFs or DOCX (not scanned images)
- Company DNA catalog is pre-seeded; live crawling is out of scope
- LLM providers (Gemini, Groq) remain available with free-tier quotas

---

## 3. Functional Requirements

### FR-01: User Registration
**Priority:** High  
The system shall allow any visitor to create a student account with name, email, and password. The system shall reject duplicate email addresses with HTTP 409. Passwords shall be hashed using bcryptjs (10 rounds).

### FR-02: User Authentication
**Priority:** High  
The system shall authenticate users via email/password and issue a signed JWT (HS256, 1-day expiry). The system shall provide a demo login button that pre-fills `demo@careerforge.ai / Demo1234!`.

### FR-03: Role-Based Access Control
**Priority:** High  
The system shall enforce RBAC: `user` (student default), `mentor`, `admin`. Protected routes shall require a valid JWT. Admin routes shall require `role: admin`. Users shall only access their own data records.

### FR-04: Resume Upload and Parsing
**Priority:** High  
The system shall accept PDF and DOCX resume files (max 5 MB). The AI parser shall extract: name, email, phone, CGPA, skills, education, projects, achievements, and certifications. Field-level F1 scores on a 30-resume benchmark: Name ≥ 95%, Email/Phone/CGPA ≥ 99%, Skills F1 ≥ 0.69.

### FR-05: ATS Score Computation
**Priority:** High  
The system shall compute an ATS score (0–100) comparing the resume against the target JD. The score shall correlate with human expert ratings at Pearson r ≥ 0.90.

### FR-06: Resume Builder
**Priority:** Medium  
The system shall provide a guided resume builder with STAR-format bullet rewrite, skill suggestion, and PDF export capabilities.

### FR-07: Company Selection and DNA
**Priority:** High  
The system shall provide a Company DNA catalog. Each entry shall specify: round sequence, eligibility criteria (CGPA, branches, backlogs), package CTC, and round-specific question categories. Students shall select up to 3 target companies.

### FR-08: JD Parsing and Intelligence
**Priority:** High  
The system shall parse the target company's JD and extract must-have skills (F1 ≥ 0.90) and nice-to-have skills (F1 ≥ 0.90). Round-wise skill mapping shall be provided.

### FR-09: Skill Gap Analysis
**Priority:** High  
The system shall compute semantic skill gap using SBERT (`all-MiniLM-L6-v2`) between student resume vectors and JD requirement vectors. The report shall include an overall match percentage, matched skills (green), missing skills (red), and weak skills (orange).

### FR-10: Roadmap 1 — Diagnostic Roadmap Generation
**Priority:** High  
Following gap analysis, the system shall generate a personalized Roadmap 1 with learning tasks targeting identified skill gaps. Each task shall have a title, description, estimated hours, difficulty, and resource links.

### FR-11: Roadmap Task Tracking
**Priority:** High  
Students shall update task status (Todo → In Progress → Done). The system shall compute and display roadmap completion percentage.

### FR-12: Mock Interview Session
**Priority:** High  
The system shall support AI-orchestrated mock interview sessions with 5–10 questions per round (Aptitude/Technical/HR). Questions shall be generated based on company + round context.

### FR-13: Speech Metrics (Browser-Side)
**Priority:** Medium  
The system shall compute speaking WPM and filler word count from Web Speech API transcription, processed entirely in the browser. No audio shall be uploaded to the server.

### FR-14: Camera Metrics (Browser-Side)
**Priority:** Low  
With opt-in camera permission, the system shall provide local eye-contact and framing feedback via MediaPipe, processed entirely in the browser. No video shall be uploaded.

### FR-15: Answer Evaluation
**Priority:** High  
The system shall evaluate mock interview answers on 5 rubric dimensions: Correctness (30%), Depth (25%), Structure (15%), Communication (15%), Relevance (15%). Final score: 0–10. AI evaluator shall achieve weighted Cohen's κ ≥ 0.30 vs. human graders.

### FR-16: Mock Performance Analytics
**Priority:** High  
The system shall display per-session analytics: overall score, per-dimension breakdown, WPM, filler count. The system shall enable side-by-side Mock 1 vs Mock 2 comparison.

### FR-17: Roadmap 2 — Improvement Roadmap
**Priority:** High  
Following Mock 1, the system shall generate Roadmap 2 targeting weaknesses identified in mock performance. Completion of Roadmap 2 shall be required before Mock 2.

### FR-18: Career Readiness Score
**Priority:** High  
The system shall compute $\text{CRS} = \operatorname{round}((0.20 \cdot \text{resumeMatch} + 0.35 \cdot \text{technical} + 0.20 \cdot \text{aptitude} + 0.10 \cdot \text{hr} + 0.15 \cdot \text{projects}) \times 10)$ where components are on a 0–10 scale (`readinessService.js`). Decision thresholds: `ready` when $\text{CRS} \ge 75$ and no evaluated round scores below `60`; otherwise `not_ready`.

### FR-19: Job Application Tracker
**Priority:** Medium  
Students shall log job applications (company, role, date, status, notes) and update status across stages: Applied → Shortlisted → Interview → Offered/Rejected.

### FR-20: AI Coach
**Priority:** Medium  
The system shall provide a conversational AI coach that uses the student's profile, gap report, and roadmap progress as context for personalized guidance. Conversations shall be persisted.

### FR-21: Mentor Dashboard
**Priority:** Medium  
Mentors shall view all mentee profiles, gap reports, mock scores, and readiness. Mentors shall add private coaching notes visible to the mentee.

### FR-22: Admin Dashboard
**Priority:** Medium  
Admins shall manage user accounts (view, promote, deactivate), manage the company catalog and question bank, and view audit logs.

### FR-23: Notifications
**Priority:** Low  
The system shall send in-app notifications for roadmap reminders, mock session completion, and readiness milestone achievements.

### FR-24: Data Export and Account Deletion
**Priority:** Medium  
Students shall export all their data as a JSON package. Students shall permanently delete their account and all associated data (requires password re-verification).

### FR-25: Demo Mode
**Priority:** High  
When `DEMO_MODE=true` or LLM quotas are exhausted, the system shall respond with pre-generated fixture responses from `server/data/demo-fixtures/llm-fixtures.json`. Demo mode shall be transparent to the user.

---

## 4. Non-Functional Requirements

### NFR-01: Performance
- API p50 latency: ≤ 500 ms for all endpoints under c=1 (measured: `/health` p50=3.54ms, `/gap` p50=9.03ms)
- API latency under c=20 concurrent requests: `/gap` p50 ≤ 200 ms (measured: 153.11ms)
- Error rate under c=20: 0% (measured: 0%)
- Client-side First Contentful Paint: ≤ 2 seconds

### NFR-02: Accuracy
- ATS score Pearson r with human experts ≥ 0.90 (measured: r=0.9640)
- JD parser F1 for must-have skills ≥ 0.90 (measured: F1=0.911)
- Interview evaluator weighted Cohen's κ ≥ 0.30 (measured: wκ=0.3403)
- Resume parser Name recall ≥ 90% (measured: 96.7%)

### NFR-03: Usability
- SUS score ≥ 68 (Acceptable threshold, Grade C) (measured: 78.62/100, Grade B Good)
- Roadmap usefulness rating ≥ 4.0/5 (measured: 4.23/5)
- Mobile-responsive design for all core student workflows

### NFR-04: Security
- All API routes requiring authentication shall be protected by JWT middleware
- Passwords stored using bcryptjs (10 salt rounds)
- HTTPS enforced in production
- Helmet.js security headers on all responses
- PII masked in all server logs
- OWASP Top 10 (2021): 9/10 Pass, 1 (A06) under periodic review

### NFR-05: Reliability
- Service cold-start UX: `ServiceWakeup` banner displayed after 3s slow response or `502`/`503`/`504` status
- LLM provider failover: automatic fallback across Gemini → Groq → OpenRouter → Ollama (with Demo Mode fixtures when configured)
- Database: MongoDB Atlas M0 with automatic failover

### NFR-06: Scalability
- Architecture supports horizontal scaling via stateless Node.js API
- MongoDB Atlas supports vertical scaling without schema changes

### NFR-07: Maintainability
- Code organized in feature modules (`modules/auth`, `modules/resumes`, etc.)
- Automated tests: 41 server Jest tests, 18 client Vitest tests, 12 Phase 19 Pytest tests + 30 parser Pytest tests (and 18/19 Phase 18 Pytest checks)
- ESLint + TypeScript (`tsc -b`) enforced

### NFR-08: Privacy
- No audio or video stored on servers (browser-only processing)
- Explicit consent required for camera/microphone access
- GDPR-compliant: data export + account deletion endpoints

---

## 5. Use Case Diagrams

### 5.1 Primary Student Journey

```mermaid
flowchart TD
    Start(["👤 Student Registers"])
    A["Upload Resume\nFR-04"]
    B["Select Target Company\nFR-07"]
    C["View JD Analysis\nFR-08"]
    D["Generate Gap Report\nFR-09"]
    E["Complete Roadmap 1\nFR-10, FR-11"]
    F["Take Mock Interview 1\nFR-12 to FR-15"]
    G["View Analytics\nFR-16"]
    H["Complete Roadmap 2\nFR-17"]
    I["Take Mock Interview 2\nFR-12 to FR-15"]
    J["View Readiness Score\nFR-18"]
    K["Track Job Applications\nFR-19"]
    End(["✅ Ready to Apply"])
    
    Start --> A --> B --> C --> D --> E --> F --> G --> H --> I --> J --> K --> End
```

### 5.2 System Actor Interactions

```mermaid
flowchart LR
    subgraph Actors
        S["👤 Student"]
        M["👨‍🏫 Mentor"]
        A["⚙️ Admin"]
        AI["🤖 AI System"]
    end
    
    subgraph Core Features
        Auth["Authentication\nFR-01 to FR-03"]
        Resume["Resume Management\nFR-04 to FR-06"]
        Company["Company DNA\nFR-07 to FR-08"]
        Gap["Gap Analysis\nFR-09"]
        Road["Roadmap\nFR-10 to FR-11, FR-17"]
        Mock["Mock Interview\nFR-12 to FR-16"]
        Score["Readiness Score\nFR-18"]
        Coach["AI Coach\nFR-20"]
        Admin["Admin Features\nFR-22, FR-23"]
    end
    
    S --> Auth
    S --> Resume
    S --> Company
    S --> Gap
    S --> Road
    S --> Mock
    S --> Score
    S --> Coach
    M --> Auth
    M --> Score
    M --> Road
    A --> Admin
    AI --> Gap
    AI --> Mock
    AI --> Coach
```

### 5.3 LLM Gateway Failover Flow

```mermaid
flowchart TD
    Request["API Request\n(LLM needed)"]
    DemoCheck{"Demo Mode\nenabled?"}
    Fixture["Return Demo\nFixture Response"]
    Primary["Try Primary\nProvider\nGemini 2.5 Flash"]
    Success1{"Success?"}
    Secondary["Try Secondary\nProvider\nGroq LLaMA 3 70B"]
    Success2{"Success?"}
    DemoFallback["Demo Fixture\nFallback"]
    Cache["Cache &\nReturn Response"]
    
    Request --> DemoCheck
    DemoCheck -->|Yes| Fixture
    DemoCheck -->|No| Primary
    Primary --> Success1
    Success1 -->|Yes| Cache
    Success1 -->|No| Secondary
    Secondary --> Success2
    Success2 -->|Yes| Cache
    Success2 -->|No| DemoFallback
```

---

## 6. Journey State Machine

The system enforces a 13-state deterministic student journey:

```mermaid
flowchart LR
    S0["ACCOUNT_CREATED"]
    S1["RESUME_STAGE"]
    S2["PROFILE_READY"]
    S3["TARGET_SELECTED"]
    S4["JD_ANALYZED"]
    S5["GAP_ANALYZED"]
    S6["ROADMAP1_ACTIVE"]
    S7["MOCK1_DONE"]
    S8["ROADMAP2_ACTIVE"]
    S9["MOCK2_DONE"]
    S10["READINESS_CHECK"]
    S11["FINAL_PREP"]
    S12["READY_TO_APPLY"]
    
    S0 --> S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7 --> S8 --> S9 --> S10 --> S11 --> S12
```

---

*Document prepared by: Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode*  
*Guide: Prof. Arunadevi Khaple | Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune*

