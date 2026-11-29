# CareerForge AI — Test & Quality Verification Report

> **Version:** 1.0 (Phase 20 Final) | **Date:** 2026-11-29  
> **Document ID:** CF-TEST-2026-001

---

## 1. Executive Summary

| Suite / Check | Framework / Tool | Total | Passed | Failed | Scope & Notes |
|---|---|---|---|---|---|
| **Server API & Unit** | Jest (`--experimental-vm-modules`) + Supertest | 41 | **41** ✅ | 0 | 4 suites: `auth`, `skills`, `health`, `phase18` |
| **Client Component & Unit** | Vitest + React Testing Library | 18 | **18** ✅ | 0 | 2 files: `phase18` (15), `phase19` (3) |
| **AI Service — Phase 19** | Pytest | 12 | **12** ✅ | 0 | `test_phase19.py` (metrics math, SUS, datasets) |
| **AI Service — Resume Parser** | Pytest | 30 | **30** ✅ | 0 | `test_resume_parser.py` |
| **AI Service — Phase 18** | Pytest | 19 | **18** | 1 | `test_phase18.py`: 1 pre-existing typo assertion in `test_normal_email` (see §4.2) |
| **TypeScript & Client Build** | `tsc -b && vite build` | — | **Pass** ✅ | 0 | 3,152 modules transformed in 21.52s |
| **Total Verified Automated Tests** | | **120** | **119** | **1** | **71/71 pass on primary Jest + Vitest + Phase 19 suites** |

---

## 2. Server Tests (Jest + Supertest)

### 2.1 Execution Environment

| Property | Value |
|---|---|
| Command | `cd server && npm test -- --verbose` |
| Runner | `node --experimental-vm-modules node_modules/jest/bin/jest.js --forceExit --detectOpenHandles --verbose` |
| Module System | ESM (`"type": "module"`) |
| Mock Strategy | `jest.unstable_mockModule()` + `mongodb-memory-server` (skills suite) |
| Duration | `14.141 s` (4 suites, 41 tests) |

### 2.2 Detailed Test Results (Observed)

#### Suite 1: `src/__tests__/auth.test.js` (4/4 Passed)
| # | Test Case | Endpoint / Unit | Result |
|---|---|---|---|
| 1 | `returns 201 and sets cookies on valid signup` | `POST /api/auth/signup` | ✅ PASS |
| 2 | `returns 409 when email already exists` | `POST /api/auth/signup` | ✅ PASS |
| 3 | `returns 400 on invalid payload (short password)` | `POST /api/auth/signup` | ✅ PASS |
| 4 | `returns 401 without a token` | `GET /api/auth/me` | ✅ PASS |

#### Suite 2: `src/__tests__/skills.test.js` (13/13 Passed)
| # | Group | Test Case | Result |
|---|---|---|---|
| 5 | `SkillsTaxonomy Model` | `creates a valid skill` | ✅ PASS |
| 6 | `SkillsTaxonomy Model` | `requires name and category` | ✅ PASS |
| 7 | `SkillsTaxonomy Model` | `enforces unique name` | ✅ PASS |
| 8 | `SkillsTaxonomy Model` | `rejects invalid category` | ✅ PASS |
| 9 | `SkillsTaxonomy Model` | `sets default level to intermediate` | ✅ PASS |
| 10 | `SkillsService` | `lists all skills with pagination` | ✅ PASS |
| 11 | `SkillsService` | `filters by category` | ✅ PASS |
| 12 | `SkillsService` | `getSkillById returns correct skill` | ✅ PASS |
| 13 | `SkillsService` | `getSkillById throws 404 for unknown id` | ✅ PASS |
| 14 | `SkillsService` | `createSkill throws 409 for duplicate name` | ✅ PASS |
| 15 | `SkillsService` | `deleteSkill removes the skill` | ✅ PASS |
| 16 | `ApiError` | `has correct factory methods` | ✅ PASS |
| 17 | `Pagination helper` | `paginatedResponse returns correct meta` | ✅ PASS |

#### Suite 3: `src/__tests__/health.test.js` (3/3 Passed)
| # | Group | Test Case | Result |
|---|---|---|---|
| 18 | `Health Endpoint` | `GET /api/health shape is correct` | ✅ PASS |
| 19 | `ApiError` | `notFound returns 404` | ✅ PASS |
| 20 | `ApiError` | `toJSON includes success:false` | ✅ PASS |

#### Suite 4: `src/__tests__/phase18.test.js` (21/21 Passed)
| Group | Tests Covered | Count | Result |
|---|---|---|---|
| `ApiError — full factory coverage` | `badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict`, `tooManyRequests`, `internal`, `toJSON shape` | 8 | ✅ PASS |
| `Auth Middleware — authenticate` | `rejects request with no token`, `rejects invalid token` | 2 | ✅ PASS |
| `Auth Middleware — authorize` | `rejects when user has wrong role`, `allows when user has correct role`, `allows when user has one of multiple roles` | 3 | ✅ PASS |
| `Readiness Score Formula` | `calculates score correctly`, `READY when score >= 75 and all rounds >= 60`, `NOT_READY when a round is below 60`, `NOT_READY when overall < 75` | 4 | ✅ PASS |
| `Notification Model Validation` | `validates a proper notification document`, `fails validation without required userId` | 2 | ✅ PASS |
| `CoachThread Model Validation` | `validates thread with messages`, `fails validation without userId` | 2 | ✅ PASS |

---

## 3. Client Tests & Production Build (Vitest + TypeScript + Vite)

### 3.1 Build Verification
- Command: `cd client && tsc -b && vite build`
- TypeScript errors: **0**
- Vite output: **3,152 modules transformed**, built in **21.52s** into `client/dist/` (chunked across `vendor`, `charts`, `motion`, `icons`, `index`).

### 3.2 Vitest Test Suites (`client/src/test/`)
- Command: `cd client && npm run test` (`vitest run`)
- Duration: `16.05s` — **2 test files passed, 18 tests passed**

#### `src/test/phase18.test.tsx` (15/15 Passed)
- `PlaceholderPage` (1): `renders title and description`
- `StatCard` (3): `renders label and value`, `shows positive trend indicator`, `shows negative trend indicator`
- `EmptyState` (1): `renders message`
- `ErrorState` (1): `renders error message`
- `SkeletonCard` (1): `renders without crashing`
- `Readiness Score Formula (pure logic)` (3): `calculates 100 for all-10 scores`, `calculates 0 for all-0 scores`, `weights technical most heavily`
- `Notification unread count` (2): `counts unread correctly`, `returns 0 when all read`
- `Kanban column grouping` (2): `all 7 columns present`, `groups applications by status`
- `Router — renders without crash` (1): `Landing page placeholder renders`

#### `src/test/phase19.test.tsx` (3/3 Passed)
- `EvaluationDashboard (Phase 19)`:
  1. `renders header, summary metrics, and default Parser tab`
  2. `switches across all 7 evaluation tabs cleanly` (`JD Extract`, `ATS Sanity`, `Scoring`, `Ablation`, `SUS Study`, `Latency`)
  3. `embeds valid synced evaluationReport.json structure`

---

## 4. AI Service Tests (Pytest)

### 4.1 Phase 19 Suite (`tests/test_phase19.py`) — 12/12 Passed (`0.21s`)
| Test Class | Cases | Result |
|---|---|---|
| `TestMetricMath` | `test_prf1_exact_match`, `test_prf1_partial_overlap`, `test_pearson_perfect_positive`, `test_spearman_monotonic`, `test_cohens_kappa_perfect`, `test_weighted_kappa_near_agreement_exceeds_unweighted`, `test_interpret_kappa_bands` | 7/7 ✅ |
| `TestBrookeSUS` | `test_sus_maximum_100`, `test_sus_minimum_0`, `test_sus_midpoint_50`, `test_bangor_grades` | 4/4 ✅ |
| `TestDatasetCompleteness` | `test_datasets_meet_phase19_sizes` | 1/1 ✅ |

### 4.2 Full Pytest Run (`pytest -v`) — 60 Passed, 1 Failed (`39.82s`)
- `tests/test_phase19.py`: **12/12 PASSED**
- `tests/test_resume_parser.py`: **30/30 PASSED** (`TestExtractContact` 8, `TestIsResume` 7, `TestExtractSkills` 4, `TestParseResume` 11)
- `tests/test_phase18.py`: **18/19 PASSED**, 1 failed:
  - Failure: `TestPIIMasking::test_normal_email` asserts `mask_email("aditya@example.com") == "a*****a@example.com"` (5 asterisks), whereas `"aditya"` has 6 characters so `mask_email` masks the 4 interior characters as `a****a@example.com`. Recorded as a minor test-string assertion typo in the Phase 18 stub helper.

---

## 5. Phase 19 Empirical Evaluation Summary

All figures below match [`docs/EVALUATION.md`](EVALUATION.md) and [`client/src/data/evaluationReport.json`](../client/src/data/evaluationReport.json) (`use_llm_fallback=False` offline mode):

### 5.1 Resume Parser ($n = 30$ labeled resumes)
| Field | Metric | Result |
|---|---|---|
| Name | Exact Match Accuracy | **96.7%** (29/30) |
| Email, Phone, CGPA | Exact Match Accuracy | **100.0%** (30/30 each) |
| Document Detection (`is_resume`) | Detection Rate | **100.0%** (30/30) |
| Sections | Set Precision / Recall / F1 | **1.0000 / 1.0000 / 1.0000** |
| Skills (regex only) | Set Precision / Recall / F1 | **P = 0.5664, R = 0.9045, F1 = 0.6922** |
| Overall Exact / Latency | Mean exact accuracy / mean ms | **98.89%** / **799.52 ms** |

### 5.2 JD Skill Extraction ($n = 20$ labeled JDs)
| Category | Precision | Recall | F1 Score |
|---|---|---|---|
| All Skills | 0.8874 | 0.9589 | **0.9203** |
| Must-Have Skills | 0.8728 | 0.9574 | **0.9113** |
| Nice-to-Have Skills | 0.8865 | 0.9617 | **0.9168** |

### 5.3 ATS Score Agreement ($n = 20$ expert-rated resumes)
- Pearson $r = \mathbf{0.9640}$, Spearman $\rho = \mathbf{0.9602}$
- MAE = **8.50 pts**, RMSE = **9.6333 pts**
- Human Mean **68.75** vs System ATS Mean **76.05** (**+7.30 pt** systematic upward bias)

### 5.4 Interview Scoring Agreement ($n = 30$ answers × 5 dims = 150 pairs)
- Evaluated dimensions: `relevance` ($w\kappa = 0.4406$), `depth` ($w\kappa = 0.2174$, unweighted $\kappa = -0.0520$), `communication` ($w\kappa = 0.2554$), `structure` ($w\kappa = 0.2984$), `confidence` ($w\kappa = 0.4690$).
- **Overall Deterministic Fallback vs Human Avg:** Unweighted $\kappa = 0.0517$ (slight), Linear Weighted $\kappa = \mathbf{0.3403}$ (fair), Pearson $r = 0.6002$, MAE = **1.23 / 10**.
- **Human Inter-Rater Baseline (R1 vs R2):** Unweighted $\kappa = 0.4234$, Weighted $\kappa = \mathbf{0.7339}$ (substantial), Pearson $r = 0.9228$, MAE = 0.37 / 10.

### 5.5 Skill Matching Ablation ($n = 20$ Resume–JD pairs)
| Variant | MAE ($\downarrow$) | RMSE ($\downarrow$) | Acc@10 ($\uparrow$) | Pearson $r$ |
|---|---|---|---|---|
| `rules_exact` | 38.85 | 45.06 | 15.0% | 0.4710 |
| `sbert_only` | 10.20 | 13.20 | 60.0% | **0.8945** |
| `rules_aliases` | 8.80 | **11.37** | 75.0% | 0.8869 |
| **`full_hybrid`** | **8.47** | 11.70 | **85.0%** | 0.8845 |

### 5.6 Usability Study ($n = 20$ SUS, $n = 12$ Roadmap ratings)
- **Mean SUS:** **78.62 / 100** (Median 77.5, SD 9.3, Range 62.5–95.0, Bangor Grade **B — Good**)
- **Roadmap Usefulness:** **4.23 / 5.00** (Relevance 4.42, Resource Quality 4.33, Completeness 4.08, Feasibility 4.08)

### 5.7 In-Process ASGI Latency Benchmark (`eval_latency.py`)
| Endpoint / Load | Reqs | p50 (ms) | p95 (ms) | p99 (ms) | RPS | Error % |
|---|---|---|---|---|---|---|
| `GET /health` ($c=1$) | 50 | **3.54** | 5.52 | 6.42 | 261.6 | 0.0% |
| `POST /analyze/resume` ($c=1$) | 50 | 4.61 | 5.79 | 6.25 | 208.7 | 0.0% |
| `POST /analyze/skills` ($c=1$) | 50 | 4.81 | 6.07 | 6.45 | 201.4 | 0.0% |
| `POST /gap/analyze` ($c=1$) | 50 | **9.03** | 10.55 | 11.10 | 109.4 | 0.0% |
| `POST /gap/analyze` ($c=20$) | 160 | **153.11** | 197.41 | 204.65 | 127.7 | **0.0%** |

---

## 6. Security Checklist Summary (OWASP Top 10)

From [`docs/SECURITY_CHECKLIST.md`](SECURITY_CHECKLIST.md):
- **9/10 PASS** (A01 Broken Access Control, A02 Cryptographic Failures, A03 Injection, A04 Insecure Design, A05 Security Misconfiguration, A07 Identification & Authentication Failures, A08 Software & Data Integrity Failures, A09 Security Logging & Monitoring, A10 SSRF).
- **1 REVIEW** (A06 Vulnerable & Outdated Components — run periodic `npm audit` / `pip-audit`).

---

## 7. Known Open Constraints

1. Regex-only skills extraction (`F1 = 0.6922`) captures adjacent non-skill phrases when LLM fallback is disabled.
2. Offline deterministic mock evaluator achieves `wκ = 0.3403` vs. `0.7339` human baseline (depth heuristic `-0.052` unweighted $\kappa$).
3. Free-tier hosting exhibits 15–30s cold-start latency after 15 minutes of inactivity (mitigated by `ServiceWakeup` UI banner and Demo Mode fixtures).
4. `tests/test_phase18.py::TestPIIMasking::test_normal_email` contains a 5-vs-4 asterisk count typo in the Phase 18 stub assertion.

---

*Report verified on 2026-11-29 by actual execution of Jest, Vitest, Pytest, `tsc -b`, and `vite build`.*
