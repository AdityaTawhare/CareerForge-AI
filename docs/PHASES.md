# CareerForge AI â€” Phases Overview

> **Last updated:** 2026-11-29  
> **Legend:** [M] Must Â· [S] Should Â· [N] Nice  
> **Status:** NOT STARTED / IN PROGRESS / DONE / SKIPPED

---

| # | Phase | Priority | Owner | Status | Parallel with | Notes |
|---|---|---|---|---|---|---|
| 1 | Foundation & Project Setup | [M] | B | DONE âœ… | â€” | Must be first |
| 2 | Design System, UI Shell & Wireframes | [M] | A | DONE âœ… | 3 | A and B work in parallel |
| 3 | Database Schema & API Foundation | [M] | B | DONE âœ… | 2 | A and B work in parallel |
| 4 | Authentication, Roles & Onboarding | [M] | B + A | DONE âœ… | â€” | Needs Phase 2 + 3 done |
| 5 | LLM Gateway & AI Infrastructure | [M] | C | DONE âœ… | 4 | C starts while A+B do auth |
| 6 | Resume Stage A: Upload & Parser | [M] | C + A | DONE âœ… | â€” | Needs Phase 5 |
| 7 | Resume Stage B: Builder & Generator | [M] | A + C | DONE âœ… | 6 (partial) | Can overlap with Phase 6 |
| 8 | Resume Analysis & Profile / Skill Passport | [M] | C + A | DONE âœ… | â€” | Needs Phase 6 + 7 |
| 9 | Target Company, JD Intelligence & Company DNA | [M] | C + B | DONE âœ… | 8 (partial) | Can overlap with Phase 8 |
| 10 | Resumeâ†”Job Matching & Skill Gap Engine | [M] | C | DONE âœ… | â€” | Needs Phase 8 + 9 |
| 11 | Roadmap 1: Placement Roadmap Generator | [M] | C + A | DONE âœ… | â€” | Needs Phase 10 |
| 12 | Learning Hub & Practice Engine | [M] | D + A | DONE âœ… | 11 | D starts while C+A do Roadmap |
| 13 | Mock Interview Engine (Core) | [M] | D + C | DONE âœ… | â€” | Needs Phase 11 + 12 |
| 14 | Voice & Behaviour Analytics | [S] | D | DONE âœ… | 13 (late) | Can start once mock basics work |
| 15 | Performance Analytics & Roadmap 2 | [M] | C + D | DONE âœ… | â€” | Needs Phase 13 |
| 16 | Company Readiness, Final Prep & Job Tools | [M] | C + B + A | DONE ✅ | â€” | Needs Phase 15 |
| 17 | AI Coach (RAG), Mentor & Placement Dashboards | [S] | C + B + A | DONE ✅ | 16 | Can overlap with Phase 16 |
| 18 | Quality: Testing, Security, Performance | [M] | D + B | DONE ✅ | 17 | Continuous, but dedicated phase |
| 19 | Evaluation & Research Evidence | [M] | C + D | DONE ✅ | 18 (partial) | 7 reproducible evals + charts + docs |
| 20 | Deployment, Demo & Documentation | [M] | B + D | DONE ✅ | — | Configs (`vercel.json`, `render.yaml`, `Dockerfile`), Demo fixtures + seeder, Cold-start UX, 10 Docs, README |

---

## Suggested Timeline (~10 weeks)

| Week | Phases | Focus |
|---|---|---|
| 1 | 1, 2, 3 | Foundation + Design + Schema (parallel) |
| 2 | 4, 5 | Auth + LLM Gateway (parallel) |
| 3 | 6, 7 | Resume Upload + Builder |
| 4 | 8, 9 | Resume Analysis + Company DNA (overlap) |
| 5 | 10, 11, 12 | Gap Engine + Roadmap + Learning Hub |
| 6 | 13 | Mock Interview Engine |
| 7 | 14, 15 | Voice Analytics + Roadmap 2 |
| 8 | 16, 17 | Readiness + Coach + Dashboards |
| 9 | 18, 19 | Testing + Evaluation |
| 10 | 20 | Deployment + Demo + Docs |

---

## Cut List (if time is short)

**Drop first (NICE):**
- Phase 14: Voice/camera â†’ text-only mocks still work
- Proctor-lite â†’ regular timed quiz
- Streaks/XP/badges
- Hindi UI

**Reduce next (SHOULD):**
- Phase 17: Coach chat â†’ simple FAQ; Mentor dashboard â†’ read-only list
- GitHub import â†’ manual skill entry
- Job Tracker â†’ simple list instead of Kanban
- Skill Passport â†’ no public link, just internal profile

**Never cut (MUST):**
- Core journey (Phases 1â€“13, 15, 16)
- Demo Mode (saves the viva)
- Evaluation (Phase 19)
- Deployment (Phase 20)
