# CareerForge AI — Evaluation Report (Phase 19)

> **Generated:** 2026-11-29  
> **Reproducibility command:** `cd ai-service && python -m evals.scripts.generate_report`  
> **Combined report artifact:** [`ai-service/evals/results/combined_report.json`](../ai-service/evals/results/combined_report.json)  
> **Frontend sync target:** [`client/src/data/evaluationReport.json`](../client/src/data/evaluationReport.json)  
> **Dashboard route:** `/app/evaluation` (live API refresh via `GET /api/admin/evaluation` for `admin` and `mentor` roles)

---

## Executive Summary

All seven Phase 19 evaluation pipelines execute directly against CareerForge AI's production Python services (`resume_parser`, `skill_extractor`, `gap_analyzer`, `ats_scorer`, FastAPI routers, and local `sentence-transformers/all-MiniLM-L6-v2` embeddings). External LLM calls are intentionally bypassed in offline evaluation mode (`use_llm_fallback=False`) so every metric is 100% deterministic and reproducible across machines without API quota variance.

| Benchmark | Dataset / Scope | Primary Metric | Result | Notes |
|---|---|---|---|---|
| **1. Resume Parser** | 30 labeled raw-text resumes | Contact Accuracy / Set F1 | Name 96.7%, Email/Phone/CGPA 100%, Sections F1=1.000, Skills F1=0.692 | Deterministic regex stage (`use_llm_fallback=False`) |
| **2. JD Skill Extraction** | 20 labeled job descriptions | All / Must-Have / Nice F1 | All F1 = **0.920**, Must F1 = **0.911**, Nice F1 = **0.917** | `TAXONOMY_MAP` + `SKILL_ALIASES` + regex split |
| **3. ATS Sanity Check** | 20 expert-rated resumes | Pearson $r$ / Spearman $\rho$ | $r = \mathbf{0.964}$, $\rho = \mathbf{0.960}$, MAE = 8.50 pts | Strong linear correlation; +7.30 pt upward bias |
| **4. Scoring Agreement** | 30 mock answers $\times$ 5 dims | Cohen's $\kappa$ / Weighted $\kappa$ | Fallback $\kappa = 0.052$, $w\kappa = \mathbf{0.340}$, $r = 0.600$ | Human inter-rater baseline: $\kappa = 0.423$, $w\kappa = 0.734$ |
| **5. Ablation Study** | 20 Resume–JD pairs | MAE / Acc@10 (Full Hybrid) | MAE drops **38.85 $\to$ 8.47 pts**, Acc@10 **15% $\to$ 85%** | Alias taxonomy yields +30.05 pt MAE gain |
| **6. User Study (SUS)** | 20 SUS + 12 Roadmap raters | Mean SUS / Roadmap Rating | SUS **78.62 / 100** (Grade B), Roadmap **4.23 / 5** | Pilot benchmark validating aggregation pipeline |
| **7. Latency & Load** | 5 endpoints, $c \in \{1,5,10,20\}$ | p50 / p95 / Error % | `/gap/analyze` p50 **9.03 ms** ($c=1$), **153.11 ms** ($c=20$), **0% err** | In-process FastAPI ASGI TestClient |

---

## 1. Resume Parser Accuracy (`evals/eval_parser.py`)

Evaluates `app.services.resume_parser.is_resume()`, `extract_contact()`, and `parse_resume(raw_text, use_llm_fallback=False)` over `evals/datasets/labeled_resumes/ground_truth.json` ($n = 30$), covering varied formats (`clean_single_column`, `bullet_skills`, `academic_cv`, `fresher_no_experience`, `pipe_separated_skills`, `missing_phone_edge_case`, `title_prefix_noise`, `compact_fresher`, `minimal_sparse_resume`).

| Field | Metric Type | Score | Correct / Total |
|---|---|---|---|
| `name` | Exact Match Accuracy | **96.7%** | 29 / 30 |
| `email` | Exact Match Accuracy | **100.0%** | 30 / 30 |
| `phone` | Exact Match Accuracy | **100.0%** | 30 / 30 |
| `cgpa` | Exact Match Accuracy | **100.0%** | 30 / 30 |
| `is_resume` | Document Detection Rate | **100.0%** | 30 / 30 |
| `skills` | Set P / R / F1 | **P = 0.5664, R = 0.9045, F1 = 0.6922** | — |
| `sections` | Set P / R / F1 | **P = 1.0000, R = 1.0000, F1 = 1.0000** | — |
| **Overall Exact** | Mean across exact fields | **98.89%** | Mean latency: **799.52 ms** |

### Error & Confusion Analysis
- **Name extraction miss (1/30):** `resume_14` (`title_prefix_noise`) returned an empty string (`expected: kavita shinde`) due to title-prefix formatting noise ahead of the candidate name.
- **Skills false positives (lower precision = 0.5664):** `extract_skills_regex()` captures phrases inside project titles, internship employer lines, and headers (e.g., `'experience'`, `'projects'`, `'tcs (3 months)'`, `'sales forecasting model'`) when running without the production LLM cleanup pass.
- **Heading sensitivity:** `resume_05` (`fresher_no_experience`) uses a `"COMPETENCIES"` section header instead of `"SKILLS"`, causing regex-only skill extraction to miss all 10 listed DevOps skills; similarly `resume_09` missed embedded systems skills under its format variant.

---

## 2. JD Skill Extraction Accuracy (`evals/eval_jd.py`)

Evaluates deterministic extraction built from production `app.services.skill_extractor.TAXONOMY_MAP` and `app.services.gap_analyzer.SKILL_ALIASES` combined with section header splitting over `evals/datasets/labeled_jds/ground_truth.json` ($n = 20$).

| Category | Precision | Recall | F1 Score |
|---|---|---|---|
| **All Skills** | 0.8874 | 0.9589 | **0.9203** |
| **Must-Have Skills** | 0.8728 | 0.9574 | **0.9113** |
| **Nice-to-Have Skills** | 0.8865 | 0.9617 | **0.9168** |

---

## 3. ATS Score Sanity Check (`evals/eval_ats.py`)

Compares `app.services.ats_scorer.analyze_resume_ats()` outputs (0–100 scale) against independent human expert ATS-friendliness ratings (1–10 normalized to 0–100) across 20 structured resumes in `evals/datasets/ats_ratings/ratings.json`.

| Metric | Value | Interpretation |
|---|---|---|
| Pearson Correlation ($r$) | **0.9640** | Strong linear correlation |
| Spearman Rank Correlation ($\rho$) | **0.9602** | Strong monotonic rank order |
| Mean Absolute Error (MAE) | **8.50 pts** | On 0–100 scale |
| Root Mean Squared Error (RMSE) | **9.6333 pts** | On 0–100 scale |
| Human Mean vs System ATS Mean | **68.75 vs 76.05** | **+7.30 pt** systematic upward bias |

**Mean ATS Section Sub-Scores (0–20 each):** Format `18.35`, Clarity `17.00`, Keywords `16.45`, Impact `13.00`, Completeness `11.25`.  
*Finding:* The rule-based ATS scorer ranks resumes reliably relative to human experts ($\rho = 0.9602$), while grading ~7.3 points more generously on baseline formatting than human reviewers who heavily penalize resumes lacking quantified metrics.

---

## 4. Interview Scoring Agreement (`evals/eval_scoring.py`)

Evaluates the deterministic fallback rubric evaluator (mirroring word-count/structure heuristics from `server/src/modules/mocks/mockService.js` plus expected-concept keyword coverage) against dual human raters (`rater_1`, `rater_2`, averaged and rounded) over `evals/datasets/human_scores/mock_answers.json` (30 answers $\times$ 5 dimensions = 150 paired ratings on a 0–10 integer scale).

| Dimension / Pair | Unweighted $\kappa$ | Linear Weighted $\kappa$ | Pearson $r$ | MAE (/10) | Weighted Band |
|---|---|---|---|---|---|
| `relevance` | 0.1329 | **0.4406** | 0.6932 | 1.07 | Moderate |
| `depth` | -0.0520 | **0.2174** | 0.7448 | 1.80 | Fair |
| `communication` | 0.0636 | **0.2554** | 0.4710 | 1.37 | Fair |
| `structure` | 0.0393 | **0.2984** | 0.5131 | 1.23 | Fair |
| `confidence` | 0.0895 | **0.4690** | 0.7943 | 0.67 | Moderate |
| **Overall AI Fallback vs Human Avg** | **0.0517** | **0.3403** | **0.6002** | **1.23** | **Fair** |
| **Human Inter-Rater Baseline (R1 vs R2)** | **0.4234** | **0.7339** | **0.9228** | **0.37** | **Substantial** |

### Honest Interpretation
1. **11-class sparsity lowers unweighted $\kappa$:** On an 11-point integer scale ($0\text{–}10$), off-by-1 predictions count as complete misses in unweighted $\kappa$ (`0.0517`). Linear weighted $\kappa$ (`0.3403`, fair) better reflects ordinal rubric alignment, with `confidence` (`0.4690`) and `relevance` (`0.4406`) reaching moderate weighted agreement.
2. **Human inter-rater ceiling:** Even trained human raters show only `0.4234` unweighted $\kappa$ (`0.7339` weighted $\kappa$), illustrating inherent subjectivity in fine-grained numeric interview rubrics.
3. **Why `depth` fails in offline fallback (`-0.0520` unweighted $\kappa$, MAE `1.80`):** Without LLM semantic reasoning, deterministic word-count heuristics under-score concise but technically dense answers. This empirically justifies retaining LLM-based rubric evaluation as primary and treating the rule fallback strictly as an outage safety net.

---

## 5. Ablation Study (`evals/eval_ablation.py`)

Evaluates four progressive skill-matching configurations over the same 20 Resume–JD pairs (with synonym differences such as `Postgres`/`SQL`, `ReactJS`/`React`, `k8s`/`Kubernetes`, `ML`/`Machine Learning`) using local `sentence-transformers/all-MiniLM-L6-v2` embeddings:

| Variant | Pipeline Components | MAE ($\downarrow$) | RMSE ($\downarrow$) | Acc@10 ($\uparrow$) | Pearson $r$ ($\uparrow$) |
|---|---|---|---|---|---|
| `rules_exact` | Case-insensitive exact keyword string matching | 38.85 | 45.06 | 15.0% | 0.4710 |
| `sbert_only` | `all-MiniLM-L6-v2` cosine similarity only | 10.20 | 13.20 | 60.0% | **0.8945** |
| `rules_aliases` | Production `gap_analyzer.match_skills()` (aliases + taxonomy) | 8.80 | **11.37** | 75.0% | 0.8869 |
| `full_hybrid` | Taxonomy alias rules + SBERT semantic rescue | **8.47** | 11.70 | **85.0%** | 0.8845 |

### Component Contribution Summary
- **Exact $\to$ Alias Rules:** Reduces MAE by **30.05 points** ($38.85 \to 8.80$) and boosts Acc@10 by **+60.0 pp**. Domain normalization (`SKILL_ALIASES`) is the single highest-leverage component.
- **Alias Rules $\to$ Full Hybrid (+SBERT):** Reduces MAE by an additional **0.33 points** ($8.80 \to 8.47$) and raises within-10-point accuracy (`Acc@10`) from **75.0% to 85.0%**, rescuing unaliased semantic paraphrases such as `Containerization` $\leftrightarrow$ `Docker` or `GitHub Actions` $\leftrightarrow$ `CI/CD`.

---

## 6. User Study (SUS) & Roadmap Usefulness (`evals/eval_user_study.py`)

Computed from `evals/datasets/user_study/pilot_study.json` using the standard **Brooke (1996) SUS formula**:
$$\text{SUS} = 2.5 \times \left(\sum_{i \in \{1,3,5,7,9\}} (x_i - 1) + \sum_{j \in \{2,4,6,8,10\}} (5 - x_j)\right)$$

> **Transparency Note (`study_type: pilot_benchmark_and_form_schema`):** This dataset provides the structured pilot benchmark verifying the Brooke (1996) calculator and 4-dimension roadmap usefulness aggregator ahead of final live classmate form collection (target: 20–30 students via Google Form).

| Metric | Value | Notes |
|---|---|---|
| **Mean SUS Score** ($n = 20$) | **78.62 / 100** | **Bangor Grade: B (Good)** (Industry benchmark threshold: 68.0) |
| Median / SD / Range | 77.5 / 9.3 / 62.5–95.0 | Buckets: `<50`: 0, `50–67.9`: 3, `68–79.9`: 8, `80+`: 9 |
| **Roadmap Usefulness** ($n = 12$) | **4.23 / 5.00** | Relevance **4.42 ± 0.51**, Resource Quality **4.33 ± 0.49**, Completeness **4.08 ± 0.51**, Feasibility **4.08 ± 0.51** |

**Qualitative Feedback Themes:** Company DNA & Round Breakdown Clarity (14 positive mentions), Closed-Loop Roadmap 2 Actionability (11 positive), Browser-Side Speech/Camera Privacy Appreciated (9 positive), Scanned PDF Parsing & Formatting Sensitivity (6 constructive), Mobile Responsiveness During Mock Coding (4 constructive).

---

## 7. API Latency & Concurrency Load Benchmark (`evals/eval_latency.py`)

Measured via FastAPI in-process ASGI `TestClient` (50 requests per endpoint at concurrency $c=1$, plus `ThreadPoolExecutor` concurrency sweep on `POST /gap/analyze`; excludes external LLM network RTT and uses JSON routers directly when `python-multipart` is absent):

| Endpoint | Reqs | p50 (ms) | p95 (ms) | p99 (ms) | Mean (ms) | Throughput (RPS) | Error % |
|---|---|---|---|---|---|---|---|
| `GET /health` | 50 | 3.54 | 5.52 | 6.42 | 3.82 | 261.6 | 0.0% |
| `POST /analyze/resume` | 50 | 4.61 | 5.79 | 6.25 | 4.79 | 208.7 | 0.0% |
| `POST /analyze/skills` | 50 | 4.81 | 6.07 | 6.45 | 4.96 | 201.4 | 0.0% |
| `POST /gap/analyze` | 50 | 9.03 | 10.55 | 11.10 | 9.14 | 109.4 | 0.0% |
| `FN parse_resume(offline)` | 50 | 369.44 | 491.57 | 656.43 | 391.93 | 2.6 | 0.0% |

### Concurrency Load Sweep (`POST /gap/analyze`)

| Concurrent Users ($c$) | Total Requests | p50 (ms) | p95 (ms) | p99 (ms) | Throughput (RPS) | Error % |
|---|---|---|---|---|---|---|
| 5 | 40 | 40.90 | 50.19 | 58.80 | 116.3 | 0.0% |
| 10 | 80 | 74.17 | 92.50 | 98.89 | 130.4 | 0.0% |
| 20 | 160 | 153.11 | 197.41 | 204.65 | 127.7 | 0.0% |

*Live HTTP load script:* [`ai-service/evals/scripts/load_test_k6.js`](../ai-service/evals/scripts/load_test_k6.js) (`k6` staging 5 $\to$ 10 $\to$ 20 VUs against live Node `:5000` and AI `:8000` servers).

---

## 8. Generated Publication Charts

All SVG figures are auto-generated in `ai-service/evals/results/charts/` by `generate_report.py`:
1. [`parser_metrics.svg`](../ai-service/evals/results/charts/parser_metrics.svg) — Field accuracy & set F1 breakdown for Resume Parser
2. [`ablation_mae.svg`](../ai-service/evals/results/charts/ablation_mae.svg) — MAE comparison across 4 ablation variants
3. [`ats_scatter.svg`](../ai-service/evals/results/charts/ats_scatter.svg) — Human vs System ATS scatter plot ($n=20$)
4. [`scoring_kappa.svg`](../ai-service/evals/results/charts/scoring_kappa.svg) — Weighted Cohen's $\kappa$ across all 5 interview rubric dimensions

