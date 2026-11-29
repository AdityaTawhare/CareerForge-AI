# CareerForge AI: A Closed-Loop, Company-Specific Placement Readiness and Multi-Modal Mock Interview System using Semantic Embeddings and LLMs

**IEEE Standard Two-Column Conference Format (IEEEtran)**

**Authors:**  
Abhishek Vishwas Darade¹, Aditya Ramdas Tawhare¹, Atharv Uttreshwar Bobe¹, Bargali Laxman Bansode¹  
**Guide:** Prof. Arunadevi Khaple¹  
¹Department of Computer Engineering, Zeal College of Engineering and Research, Pune, India

---

## Abstract

Campus recruitment drives serve as a critical bridge between academia and industry. However, engineering graduates frequently struggle in initial screening and technical rounds due to generic, disconnected preparation strategies that lack company-specific alignment. Existing solutions operate in silos — providing either keyword-based resume feedback or generic coding questions without context-aware round-by-round assessment.

In this paper, we present **CareerForge AI**, an intelligent, closed-loop placement readiness ecosystem. The system integrates automated resume parsing (`PyMuPDF`, `pdfplumber`, `python-docx`, regex, and optional NER/LLM enrichment) with **Sentence-BERT** (`all-MiniLM-L6-v2`) semantic embeddings and a curated domain alias taxonomy (`SKILL_ALIASES`) to map student competencies against real Job Descriptions (JDs) and a **Company DNA Knowledge Base**. Unlike traditional one-shot testing portals, CareerForge AI introduces a two-roadmap closed-loop learning paradigm: generating a diagnostic placement roadmap, administering AI-orchestrated multi-modal mock interviews, diagnosing weaknesses through structured rubric scoring, and generating an iterative remediation roadmap. Speech pacing and gaze indicators are processed locally in-browser via the Web Speech API and client-side video preview, preserving candidate privacy. Finally, an explainable Career Readiness Score ($0 \le \text{CRS} \le 100$) quantifies candidate readiness prior to interviews.

Empirical evaluation on curated benchmarks (30 labeled resumes, 20 labeled JDs, 20 expert ATS ratings, 30 dual-rated mock interview answers across 5 dimensions, and 20 Resume–JD ablation pairs) demonstrates strong ATS alignment (Pearson $r = 0.9640$, Spearman $\rho = 0.9602$), high JD extraction accuracy (Must-Have $F_1 = 0.9113$, Nice-to-Have $F_1 = 0.9168$), substantial error reduction via hybrid skill matching ($\text{MAE}: 38.85 \to 8.47$ pts, $\text{Acc@10} = 85.0\%$), fair offline evaluator agreement ($w\kappa = 0.3403$), zero-error in-process concurrency up to $c=20$ ($p50 = 153.11$ ms), and positive pilot usability ($\text{SUS} = 78.62/100$, Grade B — Good).

**Index Terms —** Placement Readiness, Natural Language Processing, Sentence-BERT, Large Language Models, AI Mock Interviews, Skill Gap Detection, Closed-Loop Learning, Career Readiness Score.

---

## I. Introduction

Campus recruitment is the primary employment gateway for undergraduate engineering students. Despite extensive technical coursework, candidates routinely underperform in placement interviews due to two structural gaps:

1. **Lack of Target Specificity:** Preparation is rarely tailored to the round sequence, topic weighting, or eligibility rules of specific companies (e.g., TCS NQT + Technical + HR vs. product engineering DSA + System Design rounds).
2. **Evaluation Incoherence:** Existing tools for resume improvement, aptitude practice, and mock interviews operate independently without correlating resume gaps against mock performance or guiding iterative remediation.

Commercial platforms often require paid subscriptions and rely on shallow keyword matching (e.g., TF-IDF), failing to resolve common domain equivalences (`Postgres` $\leftrightarrow$ `SQL`, `k8s` $\leftrightarrow$ `Kubernetes`). Conventional mock interview systems likewise emit single-shot scores without a structured follow-up plan.

To address these gaps, we present **CareerForge AI**, an open-source, free-tier-deployable platform offering four key contributions:

- **Hybrid Company-Specific Gap Detection:** Combines curated domain alias rules (`SKILL_ALIASES` / `TAXONOMY_MAP`) with Sentence-BERT (`all-MiniLM-L6-v2`) semantic similarity to compute round-wise gaps, reducing skill-match MAE from $38.85$ pts (exact match) to $8.47$ pts ($\text{Acc@10} = 85.0\%$).
- **Two-Roadmap Closed-Loop Architecture:** Enforces diagnostic Roadmap 1 $\to$ Baseline Mock 1 $\to$ Targeted Remediation Roadmap 2 (supporting 4 adaptation strategies) $\to$ Remedial Mock 2.
- **Privacy-Preserving Edge Speech & Camera Indicators:** Computes WPM, filler counts, assertive/hedging indicators, and video behavior indicators client-side without persistent server audio/video storage.
- **Explainable Multi-Round Career Readiness Score:** Synthesizes resume match, technical, aptitude, HR, and project scores into a transparent 0–100 score (`READY` $\ge 75$ with all rounds $\ge 60$).

---

## II. Related Work and Research Gap Analysis

| Author & Year | System / Methodology | Identified Gaps | CareerForge AI Solution |
|---|---|---|---|
| **Behera et al. (2026)** | AI Resume Analyzer (NER, TF-IDF + Cosine Similarity) | Designed strictly for recruiter screening; lacks candidate preparation and mock interviews. | Student-centric closed-loop readiness platform with round-wise gap mapping and mock interviews. |
| **Nayak et al. (2025)** | AI TalentSuite (NLP categorizer + video mock + facial proctoring) | Lacks company-specific JD mapping; heavy proctoring; no iterative remedial roadmap. | Grounded in a verified Company DNA catalog; privacy-first browser indicators; closed-loop Roadmap 2. |
| **Nandi et al. (2025)** | Sankalp (SBERT + rule engine + RL feedback + Knowledge Graph) | Broad career counseling; lacks campus recruitment round decomposition and vocal pacing evaluation. | Round-level gap decomposition (Aptitude/Technical/HR) and WPM/filler/confidence indicators. |
| **Ashrafi et al. (2023)** | Career-gAIde (CNN salary predictor + book recommendation) | Mid-career focus; static book lists; lacks interactive practice and mock assessment. | Campus placement focus with curated interactive learning hub, coding practice, and mock rooms. |

Across prior literature, no unified system integrates (a) hybrid alias + SBERT company-specific gap analysis, (b) structured two-roadmap remediation verified by paired mock sessions, (c) privacy-preserving browser perception, and (d) an explainable multi-round CRS within free-tier infrastructure constraints.

---

## III. Proposed System Architecture

CareerForge AI uses a decoupled five-tier architecture:

1. **Tier 1 — Presentation Layer (React 18 + Vite + TypeScript, Vercel):** Responsive UI with dark/light theme tokens, Zustand auth state, 7-step journey progress bar, ATS resume builder, mock interview room, analytics dashboard, cold-start wake-up UX (`ServiceWakeup`), and Demo credential autofill.
2. **Tier 2 — API Gateway & Business Orchestration (Node.js 20 + Express, Render Free, Port 5000):** Enforces JWT cookie/Bearer authentication, RBAC (`student`, `mentor`, `admin`), Helmet/CORS/rate-limit/sanitization security, Swagger UI (`/api/docs`), and a 13-state deterministic `Journey` progression (`ACCOUNT_CREATED` $\to$ `READY_TO_APPLY`).
3. **Tier 3 — AI & NLP Microservice (Python FastAPI, Hugging Face Spaces Docker / Port 7860):** Exposes `/embed`, `/parse/resume`, `/analyze`, `/gap/analyze`, `/speech/transcribe`, and `/speech/analyze`, running `sentence-transformers/all-MiniLM-L6-v2` on CPU PyTorch alongside PyMuPDF, pdfplumber, and python-docx.
4. **Tier 4 — LLM Orchestration Gateway (`server/src/llm/gateway.js`):** Routes prompts across a multi-provider fallback chain (**Gemini $\to$ Groq $\to$ OpenRouter $\to$ Ollama**) protected by per-provider circuit breakers (3 failures $\to$ 10 min cooldown), PII masking/restoration (`maskPII` / `restorePII`), SHA-256 response caching, daily per-user token quotas, Zod JSON schema validation + repair loop, and pre-seeded **Demo Mode** fixtures (`llm-fixtures.json`).
5. **Tier 5 — Persistence Tier (MongoDB Atlas M0):** Hosts **26 indexed Mongoose collections** covering identity, journeys, resumes, Company DNA (`Company`, `CompanyRound`, `JobDescription`), `GapReport`, `Roadmap`/`RoadmapTask`, `MockSession`/`MockAnswer`/`Evaluation`/`Metric`, `ReadinessReport`, `Application` Kanban tracking, `CoachThread`, `SkillsTaxonomy`, and audit/quota metadata.

---

## IV. Mathematical Formulation and Methodology

### A. Hybrid Semantic Skill Gap Analysis

Given student resume skills $\mathcal{S}_r = \{s_1, \ldots, s_n\}$ and target JD skills $\mathcal{S}_j = \{r_1, \ldots, r_m\}$, embeddings $\mathbf{v} \in \mathbb{R}^{384}$ are encoded via `all-MiniLM-L6-v2`. Cosine similarity is defined as:

$$\text{Sim}(s_i, r_j) = \frac{\mathbf{v}_{s_i} \cdot \mathbf{v}_{r_j}}{\|\mathbf{v}_{s_i}\|_2 \|\mathbf{v}_{r_j}\|_2}$$

Pure embedding similarity struggles with short domain acronyms (`JS`, `k8s`) while exact matching misses paraphrases (`Containerization` $\leftrightarrow$ `Docker`). We therefore pair `SKILL_ALIASES` / `TAXONOMY_MAP` canonical mapping $\mathcal{A}(\cdot)$ with semantic rescue: a requirement $r_j$ is matched if $\exists\, s_i \in \mathcal{S}_r$ satisfying canonical alias overlap or semantic cosine similarity above threshold $\tau$.

### B. Multi-Round Career Readiness Score

In final preparation (`server/src/modules/readiness/readinessService.js`), the composite Career Readiness Score ($\text{CRS} \in [0, 100]$) weights five verified components (each on a 0–10 normalized scale):

$$\text{CRS} = \operatorname{round}\Big(\big(0.20\,S_{\text{resume}} + 0.35\,S_{\text{technical}} + 0.20\,S_{\text{aptitude}} + 0.10\,S_{\text{hr}} + 0.15\,S_{\text{projects}}\big) \times 10\Big)$$

A candidate is marked `ready` iff $\text{CRS} \ge 75$ and no evaluated round scores below $60/100$.

### C. Mock Interview Rubric & Fallback Scoring

Each candidate answer is evaluated via AI rubric scoring on 0–10 scales (`correctness`, `depth`, `structure`, `communication`, `relevance` in production `mockService.js`, with an explicit deterministic fallback when offline) and correlated with speech pacing metrics (WPM, filler count, assertive vs. hedging ratios).

### D. System Usability Scale

Usability is measured using Brooke's (1996) standard 10-item SUS formula:

$$\text{SUS} = 2.5 \times \left(\sum_{i \in \{1,3,5,7,9\}} (x_i - 1) + \sum_{j \in \{2,4,6,8,10\}} (5 - x_j)\right)$$

---

## V. Experimental Results and Evaluation

All seven evaluation pipelines (`ai-service/evals/`) execute deterministically against production Python services with external LLM fallback disabled (`use_llm_fallback=False`) for full reproducibility.

### A. Resume Parser Accuracy ($n = 30$ labeled resumes)

| Field | Metric | Result | Correct / Total |
|---|---|---|---|
| `name` | Exact Match Accuracy | **96.7%** | 29 / 30 |
| `email`, `phone`, `cgpa` | Exact Match Accuracy | **100.0%** | 30 / 30 each |
| `is_resume` | Document Detection | **100.0%** | 30 / 30 |
| `sections` | Set P / R / F1 | **1.0000 / 1.0000 / 1.0000** | — |
| `skills` (regex stage) | Set P / R / F1 | **P = 0.5664, R = 0.9045, F1 = 0.6922** | — |
| **Overall Exact / Latency** | Mean Exact / Mean ms | **98.89%** / **799.52 ms** | — |

Error analysis showed 1 name miss (`resume_14`, title-prefix noise) and lower skills precision (`0.5664`) due to adjacent project/internship lines entering the regex skill capture before LLM cleanup.

### B. JD Skill Extraction Accuracy ($n = 20$ labeled JDs)

| Category | Precision | Recall | F1 Score |
|---|---|---|---|
| All Skills | 0.8874 | 0.9589 | **0.9203** |
| Must-Have Skills | 0.8728 | 0.9574 | **0.9113** |
| Nice-to-Have Skills | 0.8865 | 0.9617 | **0.9168** |

### C. ATS Score Correlation ($n = 20$ expert-rated resumes)

| Metric | Measured Result | Interpretation |
|---|---|---|
| Pearson $r$ | **0.9640** | Strong linear alignment |
| Spearman $\rho$ | **0.9602** | Strong monotonic rank ordering |
| MAE / RMSE | **8.50 / 9.6333 pts** | 0–100 scale |
| System vs. Human Mean | **76.05 vs. 68.75** | **+7.30 pt** systematic upward bias |

### D. Skill Matching Ablation Study ($n = 20$ Resume–JD pairs)

| Variant | Pipeline Components | MAE ($\downarrow$) | RMSE ($\downarrow$) | Acc@10 ($\uparrow$) | Pearson $r$ |
|---|---|---|---|---|---|
| `rules_exact` | Case-insensitive exact strings | 38.85 | 45.06 | 15.0% | 0.4710 |
| `sbert_only` | `all-MiniLM-L6-v2` similarity only | 10.20 | 13.20 | 60.0% | **0.8945** |
| `rules_aliases` | Taxonomy + `SKILL_ALIASES` rules | 8.80 | **11.37** | 75.0% | 0.8869 |
| **`full_hybrid`** | **Aliases + SBERT semantic rescue** | **8.47** | 11.70 | **85.0%** | 0.8845 |

Domain alias rules drive a $-30.05$ pt MAE improvement over exact matching, and adding SBERT semantic rescue raises $\text{Acc@10}$ from $75.0\%$ to **$85.0\%$** by resolving unaliased paraphrases (`Containerization` $\leftrightarrow$ `Docker`, `GitHub Actions` $\leftrightarrow$ `CI/CD`).

### E. Interview Scoring Agreement ($n = 30$ answers $\times$ 5 dimensions = 150 pairs)

| Dimension / Baseline | Unweighted $\kappa$ | Linear Weighted $\kappa$ | Pearson $r$ | MAE (/10) | Band |
|---|---|---|---|---|---|
| `confidence` | 0.0895 | **0.4690** | 0.7943 | 0.67 | Moderate |
| `relevance` | 0.1329 | **0.4406** | 0.6932 | 1.07 | Moderate |
| `structure` | 0.0393 | **0.2984** | 0.5131 | 1.23 | Fair |
| `communication` | 0.0636 | **0.2554** | 0.4710 | 1.37 | Fair |
| `depth` | -0.0520 | **0.2174** | 0.7448 | 1.80 | Fair |
| **Overall Fallback vs. Human Avg** | **0.0517** | **0.3403** | **0.6002** | **1.23** | **Fair** |
| **Human Inter-Rater Baseline (R1 vs R2)** | **0.4234** | **0.7339** | **0.9228** | **0.37** | **Substantial** |

### F. Pilot Usability & API Latency

- **Usability Benchmark (`pilot_study.json`):** Mean SUS = **78.62 / 100** ($n=20$, Median 77.5, SD 9.3, Range 62.5–95.0, Bangor Grade **B — Good**). Mean Roadmap Usefulness = **4.23 / 5.00** ($n=12$, Relevance $4.42$, Resource Quality $4.33$, Completeness $4.08$, Feasibility $4.08$).
- **API Latency (FastAPI ASGI TestClient):** `/health` ($c=1$): $p50 = \mathbf{3.54}$ ms, $p95 = 5.52$ ms, 261.6 RPS; `/gap/analyze` ($c=1$): $p50 = \mathbf{9.03}$ ms, $p95 = 10.55$ ms; `/gap/analyze` ($c=20$ concurrent, 160 reqs): $p50 = \mathbf{153.11}$ ms, $p95 = 197.41$ ms, **0.0% error rate**.

---

## VI. Discussion and Honest Limitations

1. **Parser Regex Precision (`0.5664`):** Without the production LLM cleanup pass, non-standard section headers (`"COMPETENCIES"`) or neighboring project lines degrade skill precision. Scanned image PDFs require external OCR.
2. **Offline Interview Fallback (`wκ = 0.3403`):** Deterministic word-count heuristics under-score concise technical answers (`depth` unweighted $\kappa = -0.0520$), confirming that live LLM grading must remain primary and human inter-rater agreement ($w\kappa = 0.7339$) reflects real rubric subjectivity.
3. **ATS Calibration Bias (`+7.30` pts):** Rule checks weigh structural formatting higher than human reviewers evaluating metric-backed impact.
4. **Pilot Study Scope & Single-Institution Bias:** Current benchmarks ($n=20\text{–}30$) come from a single engineering college context without a multi-month longitudinal placement conversion RCT.
5. **Free-Tier Cold Starts:** Render and HF Spaces free tiers experience 15–30s idle wake-up delays, mitigated via `ServiceWakeup` polling banners and Demo Mode fixtures.

---

## VII. Conclusion and Future Work

CareerForge AI demonstrates a practical, reproducible, and privacy-respecting architecture for company-specific placement readiness. Verified evaluation confirms high ATS rank correlation ($r = 0.9640$), high JD skill extraction F1 ($0.9203$), $+70$ percentage points of Acc@10 gain from hybrid alias + SBERT matching ($15\% \to 85\%$), zero-error load handling up to $c=20$, and Grade B usability ($\text{SUS} = 78.62$).

Future work includes expanding live cohort validation across institutions, integrating multilingual SBERT for regional language support, automating Company DNA updates via verified job feeds, and fine-tuning compact local LLMs on our dual-rated interview rubric dataset.

---

## References

[1] S. Behera, S. K. Swain, and S. R. Swain, "AI Resume Analyzer and Career Recommendation System," *Int. J. Sci. Strat. Manag. Technol.*, vol. 2, no. 6, 2026.  
[2] R. S. Nayak et al., "AI TalentSuite — Resume Enhancement, Interview Preparing and Exam Monitoring System," in *Proc. IEEE WorldSUAS*, 2025.  
[3] S. Nandi et al., "Sankalp: AI-Powered Career Guidance System," *IEEE Access*, vol. 13, pp. 202376–202394, 2025.  
[4] S. Ashrafi et al., "Efficient Resume-Based Re-Education for Career Recommendation," *IEEE Access*, vol. 11, pp. 124350–124367, 2023.  
[5] N. Reimers and I. Gurevych, "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks," in *Proc. EMNLP*, 2019, pp. 3982–3992.  
[6] J. Brooke, "SUS: A Quick and Dirty Usability Scale," in *Usability Evaluation in Industry*, Taylor & Francis, 1996, pp. 189–194.  
[7] A. Bangor, P. T. Kortum, and J. T. Miller, "An Empirical Evaluation of the System Usability Scale," *Int. J. Human-Computer Interaction*, vol. 24, no. 6, pp. 574–594, 2008.  
[8] J. Cohen, "A Coefficient of Agreement for Nominal Scales," *Educ. Psychol. Meas.*, vol. 20, no. 1, pp. 37–46, 1960.
