# Phase 20 — Deployment, Demo & Documentation

> **Priority:** [M] MUST  
> **Owner:** B (DevOps) + D (Docs/Demo)  
> **Parallel:** None — final phase  
> **Estimated effort:** Large (4–5 days)  
> **Status:** DONE ✅ (Repository artifacts, deployment configs, demo seeding, cold-start UX & all documentation complete; external cloud dashboard deployment links await manual account setup)

---

## Objective

Deploy the full stack (Vercel + Render + Hugging Face Spaces + Atlas), set up uptime monitoring, seed demo data with cached AI results, rehearse Demo Mode (works offline/without API quota), write all documentation (README, user manual, SRS, HLD/LLD, ER diagram, API docs, test report, IEEE paper skeleton, PPT outline, 3-minute demo script, viva Q&A cheat sheet).

---

## Detailed Task List

1. **Deployment:**
   - **Frontend → Vercel:** connect GitHub repo, configure build settings, environment variables
   - **Node API → Render:** free web service, configure start command, environment variables, health check
   - **Python AI service → Hugging Face Spaces:** Docker-based space (free CPU), Dockerfile, requirements, environment variables
   - **Database → Atlas M0:** already set up; configure IP whitelist for production (Render + HF Spaces IPs)
   - Environment variable checklist for each platform

2. **Uptime monitoring:**
   - UptimeRobot: monitor health endpoints for all 3 services
   - Alert on downtime (email notification)

3. **Cold start handling:**
   - Render free tier sleeps after 15 min inactivity
   - UptimeRobot ping every 14 minutes (keeps service warm)
   - Frontend shows "Service waking up..." message if API returns 503
   - Demo Mode as ultimate fallback

4. **Demo data seeding:**
   - **Demo student account:** pre-filled profile, uploaded resume, completed journey with all stages
   - **Demo company:** TCS or similar with full Company DNA, rounds, questions
   - **Cached AI results:** pre-generated gap report, roadmap, mock evaluation, readiness report
   - Stored in `data/demo-fixtures/`
   - Seed script populates demo data

5. **Demo Mode rehearsal:**
   - Toggle Demo Mode → verify all AI features work from cache
   - Test without internet → verify cached results display
   - Test with expired API quotas → verify fallback works
   - Record a practice demo run

6. **Documentation:**

   ### README.md
   - Project description, features, tech stack
   - Setup instructions (step-by-step for Windows)
   - Architecture diagram (Mermaid)
   - Screenshots
   - Team members
   - License

   ### User Manual (`docs/USER_MANUAL.md`)
   - Getting started guide
   - Feature-by-feature walkthrough with screenshots
   - FAQ

   ### SRS (`docs/SRS.md`)
   - Software Requirements Specification
   - Functional requirements (mapped to phases)
   - Non-functional requirements (performance, security, accessibility)
   - Use case diagrams (Mermaid)

   ### HLD/LLD (`docs/HLD.md`, `docs/LLD.md`)
   - High-level design: architecture diagram, data flow, component interactions
   - Low-level design: module-level details, class diagrams, sequence diagrams
   - All diagrams in Mermaid

   ### ER Diagram (`docs/ER_DIAGRAM.md`)
   - Entity-relationship diagram of all collections
   - Mermaid erDiagram

   ### API Documentation
   - Already exists as Swagger (from Phase 3)
   - Export as PDF/HTML for submission

   ### Test Report (`docs/TEST_REPORT.md`)
   - Summary of all tests (unit, integration, e2e)
   - Coverage report
   - Security audit results
   - Performance test results

   ### IEEE Paper Skeleton (`docs/IEEE_PAPER.md`)
   - Title, abstract, keywords
   - Introduction
   - Related work (use RESEARCH_GAP_ANALYSIS.md)
   - System architecture
   - Methodology
   - Implementation
   - Evaluation (use Phase 19 results)
   - Results and discussion
   - Limitations and future work
   - Conclusion
   - References

   ### PPT Outline (`docs/PPT_OUTLINE.md`)
   - 15–20 slide outline for project presentation
   - Key points for each slide

   ### Demo Script (`docs/DEMO_SCRIPT.md`)
   - 3-minute demo walkthrough
   - Exact clicks, pages, and talking points
   - Backup plan if something fails

   ### Viva Q&A Cheat Sheet (`docs/VIVA_QA.md`)
   - Expected questions + prepared answers
   - Examples:
     - "Why MERN + Python?" → Express for REST API speed; Python for NLP/ML ecosystem
     - "Why SBERT not TF-IDF?" → Semantic understanding vs keyword matching
     - "Why contextual bandit not deep RL?" → Less data needed, explainable, simpler
     - "Why Proctor-lite not face recognition?" → Privacy, bias, proportionality
     - "How do you handle privacy?" → PII masking, browser-only camera, consent, export/delete
     - "What are the limitations?" → (from Phase 19 limitations section)

---

## Files to Create

```
docs/
├─ USER_MANUAL.md
├─ SRS.md
├─ HLD.md
├─ LLD.md
├─ ER_DIAGRAM.md
├─ TEST_REPORT.md
├─ IEEE_PAPER.md
├─ PPT_OUTLINE.md
├─ DEMO_SCRIPT.md
└─ VIVA_QA.md

data/demo-fixtures/
├─ demo-student.json
├─ demo-company.json
├─ demo-resume.json
├─ demo-gap-report.json
├─ demo-roadmap.json
├─ demo-mock-session.json
├─ demo-mock-evaluation.json
├─ demo-readiness-report.json
└─ demo-coach-thread.json
```

---

## Acceptance Checklist

### Implemented & Verified in Repository ✅
- [x] Deployment configs created & verified (`vercel.json`, `render.yaml`, `ai-service/Dockerfile`, `ai-service/.dockerignore`)
- [x] Cold-start handling implemented on frontend (`ServiceWakeup.tsx` mounted in `AppShell.tsx`)
- [x] Demo student + demo company seeded idempotently (`server/src/scripts/seedDemo.js`, `npm run seed:demo`, 9 JSON files in `data/demo-fixtures/`)
- [x] Demo Mode fallback verified (`gateway.js` `callLLM` + `generate` + 16 fixture keys in `llm-fixtures.json` + one-click Login autofill button)
- [x] README updated with complete Windows setup instructions, Mermaid architecture diagram, team details, and Phase 19 results
- [x] All 10 documentation deliverables written in `docs/` (`USER_MANUAL.md`, `SRS.md`, `HLD.md`, `LLD.md`, `ER_DIAGRAM.md`, `TEST_REPORT.md`, `IEEE_PAPER.md`, `PPT_OUTLINE.md`, `DEMO_SCRIPT.md`, `VIVA_QA.md`)
- [x] All environment variables documented for Render, Vercel, HF Spaces, and local setup

### Manual External Cloud Provisioning (Team Action Before Demo)
- [ ] Frontend connected & deployed live on Vercel (`careerforge-ai.vercel.app`)
- [ ] Node API connected & deployed live on Render via `render.yaml` (`careerforge-api.onrender.com/api/health`)
- [ ] Python AI service built & deployed live on Hugging Face Spaces via `ai-service/Dockerfile`
- [ ] All three live hosted services verified communicating with Atlas M0 IP allowlist
- [ ] UptimeRobot monitors configured for `/api/health` and `/health`
- [ ] Live 3-minute demo rehearsed end-to-end by team on deployed URLs

---

## Demo Steps for Viva

1. Open the deployed app URL (Vercel)
2. Log in as demo student
3. Walk through the journey: resume → gap → roadmap → mock → comparison → readiness
4. Show one AI feature live (if quota available) OR switch to Demo Mode
5. Show Company DNA with sources
6. Show knowledge graph "Why this?"
7. Show Improvement Proof (Mock 1 vs 2)
8. Show Admin dashboard → cohort analytics
9. End: "We achieved an SUS score of X and Cohen's kappa of Y"

---

## Risks and Fallback

| Risk | Likelihood | Mitigation |
|---|---|---|
| Render service sleeping during demo | High | UptimeRobot ping; warm up 10 min before demo |
| HF Spaces slow/down | Medium | Demo Mode as fallback; all AI results cached |
| Internet down during viva | Medium | Demo Mode works offline for all AI features |
| Vercel deployment issues | Low | Test deployment 3 days before demo |
| Atlas M0 connection from Render | Low | Test connection; whitelist Render IPs |
