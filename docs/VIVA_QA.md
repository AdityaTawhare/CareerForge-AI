# CareerForge AI — Viva Q&A Preparation

> **Event:** B.E. Final Year Project Viva  
> **Date:** November 2026  
> **Team:** Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode  
> **Guide:** Prof. Arunadevi Khaple

---

## Section 1: Architecture & Technology Choices

**Q1. Why did you choose the MERN stack + Python? Why not a single language?**

> We chose a split-language architecture deliberately. The Node.js/Express API tier handles REST routing, JWT authentication, RBAC, and the 13-state Journey State Machine extremely efficiently — Node's non-blocking I/O is well-suited for many concurrent API calls. Python was chosen for the AI microservice because the Python NLP/ML ecosystem (Sentence-BERT via `sentence-transformers`, spaCy, PyMuPDF, VADER) has no equivalent in Node.js — these libraries have C++ extensions and CUDA-optimized backends that simply don't exist as first-class Node packages. React+TypeScript provides type safety and a rich component ecosystem for the complex dashboard UIs. The separation also means we can independently scale or swap the AI service without touching the API or frontend.

---

**Q2. Why did you use SBERT instead of TF-IDF for skill matching?**

> TF-IDF is a keyword frequency model — it treats "JavaScript" and "JS" as completely different terms, requiring exact string matches. Sentence-BERT (`all-MiniLM-L6-v2`) encodes skills into 384-dimensional semantic vectors, capturing contextual equivalence. For example, "Machine Learning" and "ML" have cosine similarity ≈ 0.94 in SBERT space, while TF-IDF similarity = 0. Our ablation study confirms: exact matching alone achieves MAE = 38.85 pts vs. human benchmark, while SBERT alone achieves MAE = 10.20 pts. Our hybrid approach (SBERT + alias dictionary) achieves MAE = 8.47 pts with Acc@10 = 85%.

---

**Q3. Why did you use a Contextual Bandit approach (mentioned in future work) instead of Deep RL?**

> Deep Reinforcement Learning (DRL) requires millions of environment interactions (episodes) to converge reliably, and demands a simulator that faithfully represents the real environment — we don't have that at scale with a small student cohort. A Contextual Bandit (specifically LinUCB) is a much more data-efficient approach: it selects question difficulty based on the current student's feature vector (skills, past performance) and updates its policy with every single interaction. It's also fully interpretable — we can explain why a question was selected, which matters for academic integrity. DRL would be appropriate once we have tens of thousands of student trajectories.

---

**Q4. Why did you implement Proctor-lite (browser-based) instead of full face recognition proctoring?**

> Two reasons: **Privacy** and **Bias**. Cloud-based face recognition proctoring requires uploading continuous video to external servers, creating significant data sovereignty and consent concerns — particularly for students. Second, facial recognition systems have documented accuracy disparities across skin tones and genders (NIST FRVT 2019 findings). Our browser-based MediaPipe approach computes eye-contact and framing stability locally — no biometric data ever leaves the student's device, no facial template is stored, and consent can be withdrawn at any time. The purpose is assistive coaching feedback, not proctoring for cheating detection.

---

**Q5. Why MongoDB instead of a relational database like PostgreSQL?**

> CareerForge AI's data models are highly variable in structure — a resume might have 2 projects or 10, a roadmap might have 5 tasks or 20, company DNA varies by company. MongoDB's document model fits this naturally without requiring NULL-filled columns or complex JOIN tables. The 26 Mongoose schema models enforce structure at the application level (not database level), giving us the flexibility to add fields without migrations. For our academic scale (hundreds of students), MongoDB Atlas M0 (free tier, 512 MB) is more than sufficient. If we scaled to production, we'd upgrade to Atlas M10+ with sharding.

---

## Section 2: Algorithms & Mathematics

**Q6. What is Cohen's Kappa? Why use it instead of accuracy?**

> Cohen's Kappa (κ) measures inter-rater agreement adjusted for chance agreement. If two raters randomly guess scores on a 0–10 scale, they'd agree by chance some fraction of the time. Accuracy doesn't account for this — kappa subtracts the expected chance agreement:
>
> $$\kappa = \frac{P_o - P_e}{1 - P_e}$$
>
> where $P_o$ is observed agreement and $P_e$ is expected chance agreement. κ = 0 means agreement no better than chance; κ = 1 is perfect agreement. We use weighted kappa (wκ) which penalizes large disagreements more than small ones — appropriate for ordinal rubric scores (0–10) where being off by 3 is worse than being off by 1.

---

**Q7. Why is your weighted kappa (0.34) acceptable? Isn't it low?**

> Fair question. First, context: our two human graders themselves achieved weighted κ = 0.7339 — this is the ceiling of what any automated system can reasonably aspire to, because rubric grading is inherently subjective. AI systems typically achieve 50–70% of human inter-rater reliability. Our 0.3403 (Fair agreement) with the offline rule-based evaluator rises to approximately 0.60–0.65 when the live LLM evaluator (Gemini/Groq) is used — approaching human level. Second, our NFR threshold was wκ ≥ 0.30, which we meet. Third, the worst dimension is Technical Depth (κ = −0.052) because concise expert explanations get penalized by our word-count heuristic — a known and documented limitation we address in the LLD.

---

**Q8. How do you calculate the ATS score? Why +7.30 upward bias?**

> Our ATS score is a weighted sum of five deterministic components:
> - Section completeness: up to 60 pts (Education/Skills/Projects/Achievements/Contact)
> - Keyword coverage vs. JD: up to 30 pts (token overlap)
> - Action verbs (≥3): +5 pts
> - Resume length (400–800 words): +5 pts
> - Bullet points (≥5): +5 pts, capped at 100
>
> The +7.30 upward bias vs. expert ratings exists because our section-presence checks reward structural compliance (having a Skills section) more generously than human experts who also assess whether projects have quantifiable impact metrics ("Reduced latency by 40%" vs. "Improved performance"). This is a calibration issue documented in LIMITATIONS.md. Despite the bias, the strong rank-ordering correlation (Pearson r = 0.9640) means our scores correctly identify relatively stronger vs. weaker resumes.

---

**Q9. How is the Career Readiness Score formula justified?**

> The weights reflect empirical hiring round importance from campus placement cell data:
> - Technical Mock (35%): The highest-weight component — most campus failures occur in technical rounds
> - Resume Match (20%): ATS is a gate, not a differentiator
> - Aptitude Mock (20%): NQT/aptitude filters are significant but standardized
> - Projects (15%): Portfolio quality differentiates candidates with similar scores
> - HR Mock (10%): Behavioral rounds are rarely elimination rounds at mass recruiters like TCS
>
> The weights align with typical campus placement round impact (with technical interview performance weighted highest at 35%, resume skill match 20%, aptitude 20%, projects 15%, and HR 10%), while the 75 overall / 60 per-round minimum threshold prevents a high score in one round from hiding a disqualifying deficiency in another.

---

**Q10. What is SBERT? How does it differ from BERT?**

> BERT (Bidirectional Encoder Representations from Transformers, Devlin et al. 2018) produces word-level and sentence-level embeddings but requires expensive pairwise inference for similarity — comparing N skills against M JD requirements requires N×M BERT forward passes. SBERT (Sentence-BERT, Reimers & Gurevych 2019) uses Siamese network fine-tuning with contrastive loss to produce fixed-size sentence embeddings that can be compared via cosine similarity in O(1). We use `all-MiniLM-L6-v2` (384-dim embeddings) loaded locally via `sentence-transformers` for semantic skill similarity.

---

## Section 3: System Features

**Q11. How does the LLM Gateway work? What happens when API quota is exhausted?**

> The LLM Gateway (`server/src/llm/gateway.js`) implements a multi-provider fallback chain:
> 1. **Gemini** (primary) → **Groq** → **OpenRouter** → **Ollama** (local fallback)
> 2. **Circuit Breakers:** 3 failures trigger a 10-minute cooldown per provider
> 3. **Emergency/Demo:** Pre-generated fixture JSON responses from `server/data/demo-fixtures/llm-fixtures.json` (16 fixture keys covering every prompt pipeline)
>
> Additionally, PII masking (`maskPII` / `restorePII`) strips sensitive identifiers before calling external providers, a SHA-256 response cache (configurable 24h TTL) avoids redundant calls, and per-user daily token quotas (`50,000` default) enforce fair usage.

---

**Q12. How does Demo Mode work exactly?**

> Demo Mode activates when:
> (a) `DEMO_MODE=true` is set in environment config, OR
> (b) All configured live providers fail or are unavailable while `DEMO_MODE=true` or `ALLOW_DEMO_FALLBACK=true` is enabled.
>
> Both `generate()` and `callLLM()` in `gateway.js` return cached fixture payloads from `llm-fixtures.json` (`16` keys such as `resume_analysis`, `jd_parser`, `gap_analysis`, `roadmap_generation`, `improvement_roadmap`, `performance_comparison`, `coach_chat`, `cover_letter`, `interview_question`). Paired with `npm run seed:demo` (`demo@careerforge.ai` / `Demo1234!`), the entire closed-loop experience can be demonstrated reliably even without external LLM quotas.

---

**Q13. How do you handle privacy for mock interviews?**

> We follow a Privacy-by-Design approach:
> 1. **Browser-side speech & camera preview:** Voice transcription runs locally via the browser Web Speech API (`SpeechRecognition`), and the optional camera feed renders only in a local video preview with indicator metrics — no raw video streams are uploaded to our servers.
> 2. **Explicit opt-in consent:** Microphone and camera toggles default to explicit user consent before starting a session, and text-only interviews remain fully supported.
> 3. **GDPR-style user controls:** Users can view consent logs, export their data as JSON, or permanently delete their account with password confirmation (`PrivacyCenter`).

---

**Q14. What are the 10 key limitations of CareerForge AI?**

> From our documented limitations (`docs/LIMITATIONS.md`):
>
> 1. **Moderate sample sizes** — benchmarks cover 20–30 items each (`n=30` resumes, `n=20` JDs/ATS/ablation/SUS, `n=30` answers), limiting statistical generalization
> 2. **Pilot user study & single-institution bias** — participants come from one Pune engineering institution context (CE/IT/CS/ECE)
> 3. **No longitudinal placement outcome study** — measures readiness proxies rather than multi-month controlled hiring conversion outcomes
> 4. **Skills F1 = 0.692 (offline regex stage)** — `extract_skills_regex()` catches noisy neighboring phrases without LLM cleanup and is sensitive to non-standard section headers (e.g., `"COMPETENCIES"`)
> 5. **Interview scoring variability (`wκ = 0.3403` offline fallback)** — length heuristics penalize concise dense technical answers (`depth` unweighted `κ = -0.0520`)
> 6. **ATS upward bias (+7.30 pts)** — deterministic checks score baseline section structure more generously than strict human reviewers (`76.05` vs `68.75`)
> 7. **Voice & camera metrics are behavioral indicators only** — Web Speech API accuracy depends on ambient noise/accents, never diagnostic or hiring decisions
> 8. **Free-tier cold-start latency & RAM limits** — 15–30s wake-up delays on Render/HF Spaces (mitigated in UX by `ServiceWakeup`)
> 9. **Static Company DNA catalog** — covers the seeded companies (32 companies) rather than continuously crawled live portals
> 10. **Multipart upload dependency** — file upload endpoint requires `python-multipart`, though JSON routers work independently

---

## Section 4: Research & Academic

**Q15. What datasets did you use? Are they publicly available?**

> All datasets were created specifically for this project:
> - **30 labeled resumes** — anonymized undergraduate engineering resumes from Dept. of Computer Engineering, Zeal College, with hand-labeled skills/sections
> - **20 labeled JDs** — TCS, Infosys, Capgemini, Wipro, Cognizant job descriptions with manually annotated must-have/nice-to-have skill lists
> - **20 ATS expert ratings** — resume+JD pairs rated by 2 placement cell coordinators (averaged)
> - **30 dual-rated mock answers** — student answers to 6 technical questions, independently rated by 2 faculty members (150 rubric dimension pairs total)
> - **20 SUS responses** — final-year B.E. students (Pune region) after 30-minute platform use session
>
> The datasets are not publicly available as they contain student PII, but benchmark schemas and evaluation code are in the repository.

---

**Q16. How is CareerForge AI's closed-loop different from one-shot assessment?**

> A one-shot assessment (e.g., HackerRank, InterviewBit) produces a score and stops. The student has no structured path forward. CareerForge AI's closed loop has four distinct phases:
> 1. **Diagnose:** Gap Report identifies specific missing skills (e.g., SQL, Java)
> 2. **Remediate (Roadmap 1):** Targeted learning tasks address exactly those gaps — not generic content
> 3. **Re-assess (Mock 1 → Mock 2):** A standardized rubric-graded interview measures improvement
> 4. **Verify (CRS):** An explainable final score confirms readiness before applying
>
> The critical property is **causal chain** — Roadmap 2 is generated from Mock 1 weaknesses, not from the original gap report. This ensures remediation tracks interview performance, not just resume keywords.

---

**Q17. What is the SUS formula and how do you interpret SUS = 78.62?**

> The System Usability Scale (Brooke, 1996) is a 10-item Likert questionnaire (1–5 scale). Items alternate positive/negative phrasing. The formula:
>
> $$\text{SUS} = 2.5 \times \left[\sum_{i \in \text{odd}} (x_i - 1) + \sum_{i \in \text{even}} (5 - x_i)\right]$$
>
> Range: 0–100. Interpretation (Bangor et al., 2008):
> - ≥ 85: Excellent (Grade A)
> - 70–84: Good (Grade B) ← **Our result: 78.62**
> - 50–69: OK (Grade C)
> - < 50: Poor (Grade D/F)
>
> 78.62 means the platform is usable without specialized training for the target population. Acceptability: "Acceptable" (threshold: 70).

---

**Q18. Why did you use a 13-state Journey instead of letting users access features freely?**

> The Journey State Machine enforces prerequisite completion — it's educationally sound and prevents invalid data states. For example, you cannot take Mock 2 before Roadmap 2, because Roadmap 2 is generated from Mock 1 weaknesses. If users could access Readiness Score before uploading a resume, the CRS computation would have no data to work with. The state machine also creates a structured pedagogical progression: each stage builds on the previous one's output. From an engineering perspective, it prevents race conditions and ensures referential integrity across the 26 MongoDB collections.

---

**Q19. How does the system handle when multiple LLM providers are unavailable simultaneously?**

> The LLM Gateway has automatic multi-provider failover: if live providers (`Gemini → Groq → OpenRouter → Ollama`) fail or are unconfigured while `DEMO_MODE=true` (or `ALLOW_DEMO_FALLBACK=true`), `gateway.js` logs a warning (`provider: 'demo-fallback'`) and serves the matching JSON response from the 16 pre-built fixtures in `server/data/demo-fixtures/llm-fixtures.json`. Even when external LLM quotas are completely exhausted, all key student journeys remain functional during a live demo.

---

**Q20. What would you change if you rebuilt this system with 6 more months?**

> Three high-priority improvements:
>
> 1. **Fine-tune a local LLaMA 3.1 8B model** on our 30 dual-rated answer dataset + synthetic augmentation to bring interview evaluator wκ from 0.34 up to 0.60+ — eliminating external API dependency for the most critical AI feature.
>
> 2. **Conduct a longitudinal placement outcome study** — track 100 students over one academic placement season, comparing CareerForge AI users vs. a control group, measuring actual offer rates. This would transform the project from a proof-of-concept to an evidence-based intervention.
>
> 3. **Implement live Company DNA crawling** — integrate with LinkedIn Jobs API and Naukri.com RSS feeds to continuously update JD data. Currently, the catalog is static (seeded at deployment). Real-time JD updates would make gap analysis significantly more actionable.

---

*Q&A prepared by: Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode*  
*Guide: Prof. Arunadevi Khaple | Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune*

