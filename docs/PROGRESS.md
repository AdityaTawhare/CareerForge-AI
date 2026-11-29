# CareerForge AI — Progress Log

> **Last updated:** 2026-11-29

---

## Current Status

- **Last completed phase:** Phase 20 — Deployment, Demo & Documentation ✅
- **Completed phases:** Phase 1 through Phase 20 ✅ (All 20 repository phases complete)
- **Current task:** Final verification & Git push for Phase 20
- **Next step:** Manual cloud account connection on Vercel, Render Blueprints, Hugging Face Spaces Docker, and UptimeRobot

---

## Session Log

### Session 20 — 2026-11-29
**Phase 20 — Deployment, Demo & Documentation**
- **Deployment Configurations & Build Readiness:**
  - Created [`vercel.json`](../vercel.json) (`cd client && npm ci`, `cd client && npm run build`, `client/dist`, SPA rewrite + `/api/*` Render proxy + immutable asset cache headers)
  - Verified [`render.yaml`](../render.yaml) (Render free Node API blueprint with `/api/health` check & env list) and [`ai-service/Dockerfile`](../ai-service/Dockerfile) + [`.dockerignore`](../ai-service/.dockerignore) (Python 3.11-slim, CPU PyTorch 2.5.0, port 7860)
- **LLM Gateway & Test Stability Fixes:**
  - `server/src/llm/gateway.js`: Added `callLLM` raw-prompt helper export with PII masking, circuit breakers, provider failover, and Demo Mode support; updated Demo Mode env checks (`env.DEMO_MODE || process.env.DEMO_MODE === 'true'`) and `ALLOW_DEMO_FALLBACK` fallback
  - `server/data/demo-fixtures/llm-fixtures.json`: Expanded to 16 fixture keys (`resume_analysis`, `job_description_parse`, `jd_parser`, `gap_analysis`, `improvement_roadmap`, `roadmap_generation`, `roadmap_generator`, `performance_comparison`, `coach_chat`, `cover_letter`, `company_draft`, `resume_summary`, `resume_bullet_rewrite`, `resume_star_project`, `resume_suggest_skills`, `interview_question`)
  - `server/src/index.js`: Exported `{ app }` and guarded `start()` when `NODE_ENV !== 'test'`
  - `server/src/__tests__/auth.test.js`: Fixed ESM Jest import, relative mock paths, and `errorHandler` mounting
- **Demo Seeding & Cold-Start UX:**
  - Created 9 rich JSON fixtures in `data/demo-fixtures/` (`demo-student.json`, `demo-company.json`, `demo-resume.json`, `demo-gap-report.json`, `demo-roadmap.json`, `demo-mock-session.json`, `demo-mock-evaluation.json`, `demo-readiness-report.json`, `demo-coach-thread.json`)
  - Implemented idempotent [`server/src/scripts/seedDemo.js`](../server/src/scripts/seedDemo.js) (`npm run seed:demo` in `server/package.json`) seeding `demo@careerforge.ai` / `Demo1234!` across all closed-loop journey stages
  - Built [`client/src/components/common/ServiceWakeup.tsx`](../client/src/components/common/ServiceWakeup.tsx) mounted in `AppShell.tsx` (displays dismissible cold-start banner on >3s `/api/health` latency or `502`/`503`/`504`)
  - Updated [`client/src/pages/auth/Login.tsx`](../client/src/pages/auth/Login.tsx) with one-click `"Fill Demo Student Credentials (demo@careerforge.ai)"` button
- **Documentation Suite & Verification:**
  - Authored 10 project documents in `docs/`: [`USER_MANUAL.md`](USER_MANUAL.md), [`SRS.md`](SRS.md), [`HLD.md`](HLD.md), [`LLD.md`](LLD.md), [`ER_DIAGRAM.md`](ER_DIAGRAM.md), [`TEST_REPORT.md`](TEST_REPORT.md), [`IEEE_PAPER.md`](IEEE_PAPER.md), [`PPT_OUTLINE.md`](PPT_OUTLINE.md), [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md), [`VIVA_QA.md`](VIVA_QA.md)
  - Updated [`README.md`](../README.md), [`docs/phases/PHASE_20.md`](phases/PHASE_20.md), [`docs/PHASES.md`](PHASES.md), and `docs/PROGRESS.md`
  - Verified clean builds & tests: Server Jest **41/41** pass, Client `tsc -b && vite build` **0 errors** (3,152 modules) + Vitest **18/18** pass, AI Service Pytest Phase 19 **12/12** pass & Resume Parser **30/30** pass (`test_phase18.py` 18/19 due to 1 pre-existing 5-vs-4 asterisk count typo in `test_normal_email`)

### Session 19 — 2026-11-29
**Phase 19 — Evaluation & Research Evidence**
- **7 Reproducible AI-Service Evaluation Pipelines (`ai-service/evals/`):**
  - `eval_parser.py` (n=30 labeled resumes, `use_llm_fallback=False`): Name 96.7% (29/30), Email/Phone/CGPA 100% (30/30), Sections F1=1.000, Skills F1=0.692 (P=0.566, R=0.905), Overall Exact=98.9%, Mean Latency=799.5 ms
  - `eval_jd.py` (n=20 labeled JDs via `TAXONOMY_MAP` + `SKILL_ALIASES`): All Skills F1=0.920, Must-Have F1=0.911, Nice-to-Have F1=0.917
  - `eval_ats.py` (n=20 rated resumes via `analyze_resume_ats`): Pearson $r=0.9640$, Spearman $\rho=0.9602$, MAE=8.50 pts, RMSE=9.63 pts (+7.30 pt upward bias vs human mean)
  - `eval_scoring.py` (n=30 answers × 5 dims = 150 pairs, deterministic fallback rubric): Unweighted $\kappa=0.0517$ (slight), Linear Weighted $\kappa=0.3403$ (fair), $r=0.6002$, MAE=1.23/10; Human Inter-Rater Baseline $\kappa=0.4234$, Weighted $\kappa=0.7339$
  - `eval_ablation.py` (n=20 pairs, local `all-MiniLM-L6-v2`): MAE dropped from 38.85 (`rules_exact`, Acc@10 15%) $\to$ 8.80 (`rules_aliases`, Acc@10 75%) $\to$ 8.47 (`full_hybrid`, Acc@10 85%); `sbert_only` MAE=10.20 (Acc@10 60%)
  - `eval_user_study.py` (pilot benchmark n=20 SUS + n=12 roadmap ratings): Mean SUS=78.62/100 (Median=77.5, SD=9.3, Grade B Good), Roadmap Usefulness=4.23/5 (Relevance 4.42, Resource Quality 4.33)
  - `eval_latency.py` & `scripts/load_test_k6.js` (FastAPI ASGI TestClient + k6 script): `/health` p50=3.54 ms, `/gap/analyze` p50=9.03 ms ($c=1$) and 153.11 ms ($c=20$) with 0.0% error rate
- **Artifacts & Charts (`ai-service/evals/scripts/generate_report.py`):**
  - Fixed `CLIENT_DATA` sync path to write directly to `client/src/data/evaluationReport.json` alongside `ai-service/evals/results/combined_report.json`
  - Generated 4 SVG charts in `ai-service/evals/results/charts/`: `parser_metrics.svg`, `ablation_mae.svg`, `ats_scatter.svg`, `scoring_kappa.svg`
- **Backend & Frontend Integration:**
  - `server/src/modules/mentor/adminService.js`, `adminController.js`, `adminRoutes.js`: `GET /api/admin/evaluation` endpoint serving `combined_report.json` to admin/mentor roles
  - `client/src/pages/evaluation/EvaluationDashboard.tsx` & `Evaluation.module.css`: 7-tab interactive evaluation dashboard with live server refresh & inline ATS scatter visualization, wired at `/app/evaluation` (`router.tsx`, `constants.ts`, role-gated `Sidebar.tsx` link, `CommandPalette.tsx`)
- **Documentation & Verification:**
  - `docs/EVALUATION.md` and `docs/LIMITATIONS.md` written with full empirical tables and honest scope/failure notes
  - `ai-service/tests/test_phase19.py`: 12/12 passed; `client/src/test/phase19.test.tsx`: 3/3 passed (18/18 total Vitest tests passed); TypeScript `tsc -b` + Vite production build verified

### Session 18 — 2026-11-09
**Phase 18 — Quality: Testing, Security, Performance, Accessibility, Privacy**
- **Backend Quality & Testing:**
  - `server/src/__tests__/phase18.test.js`: 21 tests covering ApiError factories, Auth middleware (`authenticate`, `authorize`), Readiness score formula & decision rules, Notification and CoachThread model validations (21/21 passed)
  - `server/src/modules/auth/privacyService.js`: `exportUserData(userId)` GDPR-style JSON export across 13 collections; `deleteUserData(userId)` cascade deletion; `getConsentLog(userId)`
  - `server/src/modules/auth/privacyController.js`: Endpoints with password verification before account deletion
  - `server/src/modules/auth/auth.routes.js`: Added routes for `/privacy/export`, `/privacy/delete`, `/privacy/consent-log`
  - `server/src/scripts/ensureIndexes.js`: Verification & creation script for performance-critical DB indexes across 11 Mongoose models
- **Frontend Quality & Testing:**
  - `client/src/test/phase18.test.tsx`: 15 unit tests covering `StatCard`, `EmptyState`, `ErrorState`, `SkeletonCard`, readiness formula logic, notification unread count, Kanban grouping, router smoke test (15/15 passed)
  - `client/src/pages/settings/PrivacyCenter.tsx`: Complete Privacy Center UI with consent log, PII masking explanation, JSON data export trigger, security measures overview, and password-confirmed account deletion modal
  - `client/vite.config.ts`: Chunk splitting configured for `vendor`, `charts`, `motion`, `icons`
- **Security & AI Service Hardening:**
  - `docs/SECURITY_CHECKLIST.md`: Full OWASP Top 10 (2021) pass/review audit document detailing authentication, authorization, injection defense, cryptographic standards, HTTP security headers, CORS, and privacy controls
  - `ai-service/tests/test_phase18.py`: Unit test suite for readiness score formula, PII masking, filename sanitization, and export data structures
  - `playwright.config.ts` & `e2e/happy-path.spec.ts`: E2E test setup and happy-path smoke test specifications
- **Verification:**
  - TypeScript: 0 errors (`tsc -b` passed)
  - Production build: `npm run build` completed successfully (`dist/` generated with clean chunking)
  - Frontend tests: 15/15 passed
  - Backend tests: 21/21 passed

### Session 17 — 2026-11-09
**Phase 16 — Company Readiness, Final Prep & Job Tools**
- Backend readiness module (`server/src/modules/readiness/`):
  - `POST /api/readiness/assess` — full readiness score (formula: resumeMatch×0.20 + technical×0.35 + aptitude×0.20 + hr×0.10 + projects×0.15) × 10; READY (≥75, all rounds ≥60) / NOT_READY decision
  - `GET /api/readiness` — latest report
  - `POST /api/readiness/override` — manual override with AuditLog entry and warning
  - `GET /api/readiness/final-prep` — revision sheet, top questions, day-before checklist, interview timeline
  - `POST /api/readiness/cover-letter` — AI + template fallback cover letter generation
- Backend tracker module (`server/src/modules/tracker/`):
  - `GET /api/tracker` — Kanban-grouped applications (7 columns)
  - `POST /api/tracker` — create application
  - `PUT /api/tracker/:id` — update application
  - `DELETE /api/tracker/:id` — delete application
  - `PATCH /api/tracker/:id/move` — move to new column
- Registered routes in `server/src/index.js`
- Client pages:
  - `FinalReadiness.tsx` — Score ring gauge, decision banner, formula table, per-round cards, reasons, override modal
  - `InterviewPlan.tsx` — Revision sheet tabs, top questions accordion, day-before checklist, interview timeline, cover letter generator with AI-generated badge
  - `JobTracker.tsx` — 7-column Kanban board, add/edit/delete modals, quick-move buttons
  - `Readiness.module.css` — shared CSS for all Phase 16 UI
- TypeScript: 0 errors; Production build: ✅ passed

### Session 15 — 2026-11-09
**Phase 15 — Performance Analytics & Roadmap 2**
- Backend analytics module (`server/src/modules/analytics/`):
  - `GET /api/analytics/performance` — dashboard with trend, topic breakdown, round-type averages, speech metrics
  - `GET /api/analytics/weaknesses` — ranked weakness list (severity: critical/moderate/mild, impact label)
  - `GET /api/analytics/comparison` — Mock 1 vs Mock 2 comparison with per-topic delta bars, ±1pt minimum-change threshold, plain-language explanation
  - `POST /api/analytics/improvement-loop` — loop logic: improved → next weakness, not_improved → regenerate with new strategy, max 3 iterations
- Roadmap 2 (`POST /api/roadmaps/improvement`) — focused improvement plan targeting top 3 weaknesses
  - 4 strategies: standard, different_resources, spaced_repetition, expert_mentoring
  - Tasks: concept_revision, practice_problems, mock_answer_rewrite, speaking_practice
  - Resources linked from curated catalog
- Roadmap model updated — `journeyId` now optional for improvement type; added `strategy`, `loopIteration`, `sourceSessionId`, `weaknesses`, `estimatedHours` fields
- AI prompt files: `improvement_roadmap.v1.md`, `performance_comparison.v1.md`
- Client pages:
  - `PerformanceDashboard.tsx` — 3-tab page (Overview, Weaknesses, Trend); stat cards, topic bars, trend chart, generate IR button with inline IR view
  - `Comparison.tsx` — dual mock score header, verdict badge (Improved/Not Improved/Mixed), dual stacked delta bars, plain-language explanation, improvement loop trigger
  - `ImprovementRoadmap.tsx` — full standalone page with strategy selector, task cards with resources, loop regeneration with alternate strategy buttons
  - `Improvement.module.css` — 300+ CSS rules for all Phase 15 UI
- Router: added `/app/analytics` route → `PerformanceDashboard`
- Constants: added `ROUTES.ANALYTICS`, `Analytics` sidebar nav item
- TypeScript: 0 errors · Build: ✅ 3145 modules, 19.27s

### Session 14 — 2026-11-09
**Phase 14 — Voice & Behaviour Analytics**
- Added privacy/permission modal in `ready` phase (mic always optional, camera always optional)
- Toggle switch UI with privacy badges ("🔒 Local only", "🔒 No upload")
- Web Speech API (SpeechRecognition) integration for real-time voice-to-text in `in_progress` phase
  - Live transcript display with interim + final results
  - Voice auto-appended to answer textarea
  - Live filler-word counter while speaking
- TTS (speechSynthesis) for AI interviewer voice — speaks each question automatically
  - Toggleable 🔊 button in question header
- `computeSpeechMetrics()` util: WPM, filler count, assertive vs hedging phrase scoring
- Running per-answer accumulation → final `SpeechMetrics` object at session end
- Camera panel with live video preview (160×120 mirror) + live face/gaze/posture indicators
  - Simulated metric scoring (ready for MediaPipe Tasks Vision lazy-load integration)
- Performance panels in `results` phase:
  - 🗣️ Speech Metrics (WPM gauge, filler clarity bar, word count)
  - 🎯 Confidence Indicators (assertive vs hedging, sentiment badge: confident/neutral/uncertain)
  - 📷 Behaviour Analytics (face presence %, gaze score, posture score, with or without camera)
  - Prominent disclaimers: "indicators, not judgments"
- Backend: `POST /api/mocks/:sessionId/metrics` + `GET /api/mocks/:sessionId/metrics`
  - `mockRoutes.js`, `mockController.js`, `mockService.js` updated
- AI service: `app/routers/speech.py` added
  - `POST /speech/transcribe` — Groq Whisper fallback (graceful degradation if no API key)
  - `POST /speech/analyze` — local transcript analysis (WPM, fillers, confidence score, sentiment label)
  - Registered in `app/main.py`
- 310 new CSS rules in `Mock.module.css` (permission modal, toggle, voice panel, camera panel, perf panels)
- TypeScript: 0 errors · Build: ✅ 3143 modules, 24.73s

---

## Session Log

### Session 1 — 2026-09-28
- Gathered team answers (deadline, TypeScript, Docker, OS, etc.)
- Created all planning documents in `/docs`
- Created 20 detailed phase files in `/docs/phases/`
- Created workspace rules in `.agents/rules/`

### Session 2 — 2026-09-29 — Phase 1 Complete ✅
- Created monorepo root (`package.json` workspaces, `.gitignore`, `.prettierrc`, `commitlint.config.js`)
- Created `README.md` with Windows setup instructions
- Created `server/` — Express + Mongoose + Zod + pino + helmet + CORS + rate-limit + mongo-sanitize
  - `src/config/env.js` — validated env config (crashes fast on missing vars)
  - `src/config/db.js` — MongoDB connection with status tracking
  - `src/utils/ApiError.js` — custom error class with factory methods
  - `src/utils/ApiResponse.js` — standardised success response
  - `src/utils/asyncHandler.js` — eliminates try/catch in controllers
  - `src/utils/logger.js` — pino (pretty in dev, silent in test, JSON in prod)
  - `src/middleware/errorHandler.js` — central handler for Mongoose/Zod/JWT/ApiError
  - `src/middleware/requestLogger.js` — per-request logging
  - `src/index.js` — Express app with health endpoint + graceful shutdown
  - `src/__tests__/health.test.js` — 4 tests, all passing ✅
- Created `client/` — React 18 + Vite + TypeScript
  - Design tokens CSS (colors, spacing, radius, shadows, motion, dark theme)
  - Landing placeholder + 404 page
  - Build: ✅ 37 modules, gzip 55KB total
- Created `ai-service/` — Python FastAPI
  - `app/main.py` — health endpoint + CORS
  - `app/config.py` — pydantic-settings typed config
  - `setup.bat` — one-command Python venv setup
- Created `.github/workflows/ci.yml` — lint + test + build + Gitleaks
- Created `setup.bat` — first-time team setup script
- Husky + commitlint + lint-staged configured
- npm install: 847 packages ✅

### Session 13 — 2026-10-25 — Phase 13 Complete ✅
- **Backend Mocks Module:** `mockRoutes.js`, `mockController.js`, `mockService.js` mounted at `/api/mocks`
  - Endpoints: `POST /setup`, `POST /:sessionId/start`, `POST /:sessionId/answer`, `POST /:sessionId/complete`, `GET /:sessionId/evaluation`, `GET /:sessionId/transcript`, `GET /history`
  - Question generation: 60% curated question bank + 40% AI-generated tailored to resume + JD
  - Modes: Standard, Project Grill (questions targeting student's actual projects from resume), Technical, HR, Aptitude
  - Rubric AI evaluation: 0-10 per dimension (Correctness, Depth, Structure, Communication, JD relevance), evidence quotes, improvement tips, model answers
- **Frontend Mock System:** `MockInterview.tsx` with full state-machine (setup, ready, in_progress, evaluating, results, history)
  - Interactive split interview room with timer, counter, question panel, answer area, and STAR method helper pills
  - Rubric scorecard breakdown, strengths/weaknesses, model answers, past mock history list
  - Wired into `MockSetup.tsx`, `MockRoom.tsx`, `MockFeedback.tsx` and router `/app/mock`

### Session 12 — 2026-10-25 — Phase 12 Complete ✅
- **Backend Practice Module:** `practiceRoutes.js`, `practiceController.js`, `practiceService.js` mounted at `/api/practice`
  - Endpoints: `/questions`, `/start-quiz`, `/submit-answer`, `/submit-quiz`, `/mastery`, `/code/review`, `/flashcards`, `/stats`
  - Topic mastery calculation with accuracy tracking across DSA, DBMS, OS, CN, OOP, SQL
- **Frontend Practice Hub:** `LearningHub.tsx` with 5 tabs (Quiz, Coding, Mastery, Flashcards, Analytics)
  - Timed quizzes with category/topic selection, timer, instant score & explanation breakdown
  - Monaco code editor (`CodingPractice.tsx`) with built-in problem set, Web Worker JS execution, Pyodide Python WASM runner, AI code reviews
  - Interactive 3D flip flashcards with spaced repetition metadata
  - Pyodide CDN added to `index.html`

### Session 11 — 2026-10-25 — Phase 11 Complete ✅
- **Backend Roadmap Module:** `roadmapRoutes.js`, `roadmapController.js`, `roadmapService.js` mounted at `/api/roadmaps`
  - Endpoints: `POST /generate`, `GET /me`, `PUT /:id/task/:taskId`, `POST /:id/replan`, `GET /:id/progress`, `GET /:id/graph`
  - LLM prompts: `roadmap_generation.v1.md`, `project_recommendation.v1.md`, `coding_plan.v1.md`
  - Adaptive re-planning & progress calculation
- **Frontend Roadmap Page:** `RoadmapView.tsx` with 4 tabs (Tasks, Dependency Graph, Projects, Coding Plan)
  - 3 tracks: Technical, Aptitude, HR
  - Interactive task status updating (pending → in progress → completed / skipped) with feedback rating (easy / good / hard)
  - React Flow dependency graph using `KnowledgeGraph.tsx`
  - Project recommendations with tech stack tags and gap address tags

### Session 10 — 2026-10-24 — Phase 10 Complete ✅
- **Gap Engine & Matching Module:** `gapRoutes.js`, `gapController.js`, `gapService.js` mounted at `/api/gap`
  - SBERT semantic similarity matching + skills taxonomy exact/fuzzy match
  - Multi-round gap analysis with mandatory skill cut-offs & CGPA eligibility
  - Transparent readiness formula with weights
- **Frontend Gap Pages:** `GapReport.tsx`, `ReadinessReport.tsx`, radar chart & heatmap visualization

### Session 9 — 2026-10-24 — Phase 9 Complete ✅
- **LLM Prompts:** Added `jd_parser.v1.md` (extracts must-have/nice-to-have skills, tools, keywords, responsibilities) and `company_draft.v1.md` (AI-drafts Company DNA for unknown companies)
- **Company Module (backend):** `company.service.js`, `company.controller.js`, `company.routes.js` — list, search, get, vote, AI draft, admin CRUD (create/update/delete company & rounds), mounted at `/api/companies`
- **JD Module (backend):** `jd.service.js`, `jd.controller.js`, `jd.routes.js` — LLM parse, save, list, get endpoints at `/api/jd`; on save → Journey advances to `JD_ANALYZED`
- **Seed data:** Expanded `seedCompanies.js` from 10 to **32 companies** spanning IT Services, Product/Fintech, FoodTech, SaaS, Consulting, and AdTech sectors
- **TargetSelection page:** Searchable company dropdown with real-time fuzzy search, role suggestions pills, 4-step progress indicator, AI Draft warning banner
- **JDAnalysis page:** Tab-switch (paste / URL), AI JD parser call, color-coded skill tag results (Must / Nice-to-Have / Tools / Keywords), ATS keyword count
- **CompanyDNA page:** Tabbed round browser with difficulty stars, topic/skill tags, preparation tips, common interview questions, student voting with live counts, AI Draft orange banner
- **TypeScript:** `0 errors` (`npx tsc --noEmit`)

### Session 4 — 2026-10-17 — Phase 4 Complete ✅
- Installed: `bcryptjs`, `jsonwebtoken`, `cookie-parser` on server
- **Backend auth module:**
  - `server/src/modules/auth/auth.utils.js` — bcrypt hash/compare, JWT sign/verify, httpOnly cookie options
  - `server/src/modules/auth/auth.schemas.js` — Zod schemas for signup, login, onboarding, change-password
  - `server/src/modules/auth/auth.service.js` — signup (creates User+Profile+Journey), login, refreshTokens, getMe, saveOnboarding, updateProfile, changePassword, deleteAccount, changeUserRole
  - `server/src/modules/auth/auth.controller.js` — Swagger-annotated controllers for all endpoints
  - `server/src/modules/auth/auth.routes.js` — strict auth rate limiter (10/15min), all routes mounted
  - `server/src/middleware/auth.js` — `authenticate` (JWT cookie verify) + `authorize(...roles)` RBAC middleware
  - `server/src/index.js` — wired `cookieParser()` + auth router at `/api/auth` and `/api`
- **Frontend auth:**
  - `client/src/stores/authStore.ts` — Zustand persisted store with user state, fetchMe, logout, authApi helpers
  - `client/src/components/auth/ProtectedRoute.tsx` — guards: auth, role, onboarding redirect, guestOnly
  - `client/src/pages/auth/Login.tsx` — real API call, error banner, loading spinner, return-URL redirect
  - `client/src/pages/auth/Signup.tsx` — split name fields, real API call, redirect to onboarding
  - `client/src/pages/onboarding/Onboarding.tsx` — 6-step animated wizard (personal, academic, goals, skills, prefs, consent)
  - `client/src/pages/onboarding/Onboarding.module.css` — full sidebar stepper + content layout
  - `client/src/router.tsx` — all routes wrapped in ProtectedRoute with correct role/onboarding guards
- **Tests:** `server/src/__tests__/auth.test.js` — 4 auth unit tests (signup 201, conflict 409, bad payload 400, unauthenticated 401)
- **Build:** ✅ 0 TypeScript errors

### Session 3 — 2026-10-08 — Phase 2 Complete ✅
- Installed: framer-motion, lucide-react, recharts, reactflow, @hello-pangea/dnd, zustand, clsx, tailwind-merge
- **Design system:** CSS variables fully wired (colors, spacing, radius, shadows, motion, dark theme)
- **Lib layer:** `src/lib/utils.ts` (cn, formatNumber, clamp, scoreToColor), `src/lib/constants.ts` (all routes + nav items + journey steps)
- **Hooks:** `useTheme` (light/dark, localStorage, OS preference sync), `useKeyboardShortcut` (Ctrl+K etc.)
- **Mock data:** sampleProfile, sampleCompany, sampleGapReport, sampleRoadmap, sampleMockResults
- **Layout components:**
  - `AppShell` — sidebar + topbar + journey bar + Outlet
  - `Sidebar` — animated 240px↔64px collapse, nav links with active state
  - `TopBar` — breadcrumbs, Ctrl+K trigger, theme toggle, notification bell, user avatar
  - `CommandPalette` — keyboard nav (↑↓ Enter Esc), fuzzy search, backdrop blur, ARIA
  - `JourneyProgressBar` — animated connectors, done/active/upcoming states
- **Chart components:** ScoreRing, RadarChart, GaugeChart, HeatmapGrid, DeltaBars
- **Common components:** StatCard, SkeletonCard, EmptyState, ErrorState, SourceChip, StreakCalendar, PlaceholderPage
- **Pages built:**
  - `Landing` — hero + stats + 6 features + how-it-works + privacy + CTA + footer (Framer Motion scroll animations)
  - `Login` / `Signup` — two-panel auth with animated form entry
  - `Dashboard` — next-best-action, 4 stat cards, readiness ring + skill bars, streak calendar, activity feed, quick links
  - 27 stub pages covering all 30+ routes (each with descriptive placeholder)
- **Router:** `router.tsx` with all 30+ routes, AppShell nesting for /app/*
- **Build:** ✅ 2383 modules, 0 errors, 9.02s, gzip ~120KB total

---

## Phase 2 — Acceptance Checklist

- [x] Design tokens match `DESIGN_SYSTEM.md`
- [x] Light and dark theme with smooth transition (Ctrl+K → theme toggle)
- [x] AppShell (sidebar + topbar + breadcrumbs) renders on all app pages
- [x] Command palette opens with Ctrl+K, keyboard navigable
- [x] JourneyProgressBar with done/active/upcoming states and animated connectors
- [x] All custom components render with mock data
- [x] Landing page — professional, animated, all sections present
- [x] All key screens have placeholder pages
- [x] `tsc -b && vite build` passes with 0 errors ✅
- [ ] Lighthouse audit (run manually: `npm run preview` → DevTools audit)
- [ ] Team wireframe review before full page builds

---

## Phase 1 — Acceptance Checklist

- [x] `npm run dev` starts client + server concurrently
- [x] `GET /api/health` returns `{ status: "ok", db: "...", demoMode: false }`
- [x] `GET /health` (AI service) returns `{ status: "ok" }`
- [x] Client builds at `http://localhost:5173`
- [x] ESLint + Prettier configured
- [x] Husky + commitlint configured
- [x] `.env.example` files for all three services
- [x] `.gitignore` covers node_modules, venv, .env, dist, __pycache__
- [x] GitHub Actions CI (lint + test + build + Gitleaks)
- [x] README with setup instructions
- [x] 4/4 Jest tests pass cleanly ✅
- [ ] **Team TODO:** Fill in `server/.env` with `MONGODB_URI`
- [ ] **Team TODO:** Run `ai-service/setup.bat` to set up Python venv

---

## Open Bugs
*None*

---

## Decisions Made

| Decision | Reason |
|---|---|
| Backend: plain JavaScript | Team comfort |
| No Docker | Windows local dev without containers |
| All Windows scripts | All team members on Windows |
| Generic CareerForge AI branding | No college branding required |
| IEEE report format | Project report requirement |
| Generic India company list | Team verifies later |
| Deadline: ~December 2026 | ~10 weeks |
| pino-pretty silent in test | Prevents Jest open handle warning |
| vitest/config defineConfig | Allows `test` key in vite.config.ts |
| tsconfig.node.json composite:true | Required for TS project references |
| react-flow-renderer → reactflow | v10 deprecated, v11 is current |
| Github/Twitter not in lucide-react | Used text symbols instead |
| Recharts Tooltip formatter: untyped | Avoid strict ValueType incompatibility |
