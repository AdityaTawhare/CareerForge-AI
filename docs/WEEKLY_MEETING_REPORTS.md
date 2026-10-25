# CareerForge AI — Weekly Meeting Reports (Weeks 3 to 6)

**Project Title:** AI career Management Platform (CareerForge AI)  
**Guide Name in Logbook:** Prof. Lina H. Desale  
**Students:**  
1. B21023 — Abhishek Vishwas Darade  
2. B23040 — Aditya Ramdas Tawhare  
3. B21016 — Atharv Uttreshwar Bobe  
4. B21009 — Bargali Laxman Bansode  

---

## WEEK 3 (Page 12)
* **Date:** `15/9/26`  
* **Title of Project:** `AI career Management Platform`

### Work done by Students (short):
• Formulated detailed Software Requirement Specification (SRS) following IEEE standards.  
• Gathered functional requirements for Student, Faculty Mentor, and Placement Cell Admin roles.  
• Identified non-functional requirements including response latency, data security, and in-browser privacy.  
• Designed conceptual system architecture and Entity-Relationship (ER) diagram for data models.  
• Defined data structures for user profiles, resume entities, and round-wise evaluation records.  
• Conducted feasibility analysis for running local browser-based speech and gaze tracking.

### Agenda for next meeting:
• Finalize frontend UI wireframes and user interaction flow.  
• Define the 13-state deterministic journey progression machine.  
• Finalize API endpoint specifications and schema validation rules.

---

## WEEK 4 (Page 13)
* **Date:** `22/9/26`  
* **Title of Project:** `AI career Management Platform`

### Work done by Students (short):
• Designed UI/UX wireframes and comprehensive design system tokens (colors, typography, components).  
• Designed the deterministic 13-state Journey Machine (ACCOUNT_CREATED to READY_TO_APPLY).  
• Developed frontend page layouts for Landing, Dashboard, ATS Resume Builder, and Gap Visualizer.  
• Formulated the mathematical Career Readiness Score formula: $0.30(Resume) + 0.25(Apt) + 0.30(Tech) + 0.15(HR)$.  
• Established REST API routing structure and Zod schema validation contracts for Node.js backend.  
• Selected Sentence-BERT (`all-MiniLM-L6-v2`) for semantic resume-to-JD matching.

### Agenda for next meeting:
• Implement backend database schemas with Mongoose and compound indexes.  
• Curate and seed initial Company DNA knowledge base and skills taxonomy.  
• Setup Python FastAPI microservice environment for resume parsing and NLP.

---

## WEEK 5 (Page 14)
* **Date:** `29/9/26`  
* **Title of Project:** `AI career Management Platform`

### Work done by Students (short):
• Implemented 26 Mongoose database models with indexing (Users, Resumes, Journeys, GapReports, Roadmaps).  
• Pre-seeded Company DNA database with 10 companies and 34 hiring rounds (TCS, Google, Capgemini, etc.).  
• Populated skills taxonomy with 33 core categories covering DSA, Core CS, and Aptitude.  
• Configured Python FastAPI microservice with PyMuPDF document parser and spaCy NER pipeline.  
• Implemented Multi-Provider LLM Gateway architecture supporting Google Gemini and Groq Cloud fallback.  
• Verified database seed scripts and validated API endpoints with unit tests.

### Agenda for next meeting:
• Consolidate SRS documentation and problem analysis for Project Review–II.  
• Create end-to-end operational system flow diagrams and conceptual design visuals.  
• Prepare Review–II presentation slides according to evaluation rubrics.

---

## WEEK 6 (Page 15)
* **Date:** `6/10/26`  
* **Title of Project:** `AI career Management Platform`

### Work done by Students (short):
• Completed and verified the final Software Requirement Specification (SRS) documentation.  
• Prepared comprehensive System Operational Flow Architecture diagram (6-stage pipeline).  
• Validated requirement traceability matrix against completed Stage-I deliverables.  
• Completed comparative study matrix against existing platforms (LinkedIn, LeetCode, Pramp).  
• Prepared 22 presentation slides for Project Stage-I Review–II following college guidelines.  
• Conducted team dry run and viva preparation for Review–II presentation on 10/10/2026.

### Agenda for next meeting:
• Appear for Project Stage-I Review–II and incorporate panel feedback.  
• Begin Phase 4 implementation (Authentication, JWT cookies, and RBAC route guards).  
• Initiate integration of live Web Speech mock interview room.

---

## WEEK 7 (Page 16)
* **Date:** `13/10/26`  
* **Title of Project:** `AI Career Management Platform`

### Work done by Students (short):
• Implemented complete authentication system using JWT access tokens (15 min) and refresh tokens (7 days) stored in httpOnly cookies for XSS protection.  
• Built Role-Based Access Control (RBAC) middleware (`authenticate`, `authorize`) to guard student, mentor, and admin routes independently.  
• Developed a 6-step onboarding wizard (personal info, academic details, target goals, self-rated skills, preferences, and consent) integrated with Zustand persisted state on the frontend.  
• Configured Multi-Provider LLM Gateway with automatic circuit-breaker fallback: Gemini 2.5 Flash → Groq LLaMA 3.3 → OpenRouter → Ollama local; includes SHA-256 response caching, per-user daily token quota (50,000 tokens), and one-shot JSON repair loop.  
• Implemented PII Masking utility that replaces phone numbers, emails, Aadhaar, PAN, LinkedIn, and GitHub URLs with placeholders before any LLM call, and restores them in the response.  
• Built a versioned Prompt Registry loading `.md` template files with `{{variable}}` interpolation for `resume_analysis`, `gap_analysis`, `interview_question`, and `roadmap_generator` prompts.  
• Upgraded FastAPI AI microservice to load `all-MiniLM-L6-v2` sentence-transformer embedding model at startup and expose `/embed` and `/embed/batch` endpoints (384-dim vectors).  
• Deployed Demo Mode infrastructure: fixture JSON pre-loaded at startup; admin toggle endpoint returns stored fixtures instead of live LLM calls, enabling offline viva demonstration.

### Agenda for next meeting:
• Begin Phase 6 — Resume Upload & Parser (PDF/DOCX extraction, FastAPI `/parse/resume` endpoint).  
• Integrate resume parsing output with LLM Gateway for structured ATS analysis.  
• Build Resume Hub frontend page with drag-and-drop upload and parsed data preview.

---

## WEEK 8 (Page 17)
* **Date:** `20/10/26`  
* **Title of Project:** `AI Career Management Platform`

### Work done by Students (short):
• **Resume Upload & Parsing Engine (Phase 6):** Built dual-format (PDF/DOCX) extraction microservice in FastAPI using PyMuPDF and python-docx; implemented heuristic section segmentation with spaCy NER and LLM fallback for non-standard templates; added scanned PDF detection, per-field confidence scoring, and interactive human-correction editor (`ParsedResumeEditor.tsx`).  
• **ATS Resume Builder & Generator (Phase 7):** Developed step-by-step interactive builder form adhering to the Unified Resume Schema; implemented 4 ATS-optimized single-column templates (Modern, Professional, Academic, Minimal) with zero-latency live preview; integrated LLM writing helpers (metric-quantified bullet rewrites, STAR-method project descriptions, summary generator); added client-side PDF (`@react-pdf/renderer`) and DOCX export (`docx`), 30-second debounced autosave, and multi-version resume management.  
• **ATS Scoring Engine (Phase 8):** Engineered rule-based and NLP ATS evaluation engine in Python AI service calculating weighted overall score (0–100) across Keywords (25%), Format (20%), Impact & Metrics (20%), Clarity (20%), and Completeness (15%); generated prioritized issue checklist with severity classifications (Critical, Warning, Info) and actionable fix suggestions.  
• **Skill Extraction & Taxonomy Mapping (Phase 8):** Implemented contextual skill extractor mapping extracted skills to canonical taxonomy categories; assigned evidence-backed proficiency levels (beginner, intermediate, advanced, expert) based on occurrences, tenure, and project highlights.  
• **Student Profile & GitHub Intelligence (Phase 8):** Built unified student profile dashboard aggregating academic details, CGPA, target roles, and live GitHub integration via public REST API (extracting repositories, languages, star count, and project descriptions).  
• **Skill Passport v1 (Phase 8):** Implemented verifiable digital Skill Passport featuring category-filtered skill credentials backed by tangible evidence badges (📄 Resume Mention, 🐙 GitHub Repository, 🎯 Assessment / Mock, 👤 Self-Rated) with visual proficiency meters and overall readiness index.  
• Verified complete frontend TypeScript compilation with zero errors (`npx tsc --noEmit`).

### Agenda for next meeting:
• Initiate Phase 9 — Target Company Intelligence, JD Parser & Company DNA module.  
• Build Job Description parser in AI service to extract must-have vs nice-to-have skills, experience, and responsibilities.  
• Implement RAG-backed Company DNA retrieval for interview rounds, pattern analysis, and student verification votes.

---

## WEEK 9 (Page 36)
* **Date:** `24/10/26`  
* **Title of Project:** `AI Career Management Platform`

### Work done by Students (short):
• **Target Company & Role Selection (Phase 9):** Built searchable company dropdown with fuzzy matching against knowledge base; implemented auto-suggestion of typical roles when a company is selected; added 4-step visual progress indicator guiding students from company selection through JD input, Company DNA review, and Gap Analysis.  
• **JD Intelligence / Parser (Phase 9):** Created LLM-powered JD parser prompt (`jd_parser.v1.md`) and FastAPI-backed Node.js route (`POST /api/jd/parse`) that extracts must-have skills, nice-to-have skills, tools, responsibilities, ATS keywords, experience range, and education requirements from raw job description text; built rich structured results display with color-coded skill categories.  
• **Company DNA Module (Phase 9):** Implemented full Company DNA page with tabbed round browser, difficulty star ratings, topic and skill tags, preparation tips, and common questions per round; added student voting system (`POST /api/companies/:id/vote` and `/:id/rounds/:roundId/vote`) with live vote counts.  
• **AI Draft Handling (Phase 9):** Built fallback AI company draft pipeline (`company_draft.v1.md` prompt + `GET /api/companies/search`) for companies not found in the knowledge base; AI-generated data prominently labeled "Unverified — AI Draft" with orange warning banners throughout the UI.  
• **Backend CRUD & Routes (Phase 9):** Created full company module (`company.service.js`, `company.controller.js`, `company.routes.js`) with admin KB editor endpoints (create/update/delete company and rounds, bulk verify); created JD module (`jd.service.js`, `jd.controller.js`, `jd.routes.js`) with parse, save, list, and get endpoints; mounted both under `/api/companies` and `/api/jd` respectively.  
• **Journey State Integration (Phase 9):** On JD save, Journey document is updated to `JD_ANALYZED` state linking `companyId`, `jobDescriptionId`, and `role`.  
• Verified complete frontend TypeScript compilation with zero errors (`npx tsc --noEmit`).

### Agenda for next meeting:
• Initiate Phase 10 — Personalized Preparation Roadmap v2 (AI-generated, milestone-gated).  
• Build gap analysis engine integrating JD-extracted skills vs student Skill Passport.  
• Design adaptive roadmap with weekly task scheduling and progress tracking.

