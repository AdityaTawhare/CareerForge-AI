# CareerForge AI — Honest Limitations & Constraints (Phase 19)

> **Last updated:** 2026-11-29  
> Following Phase 19 academic integrity guidelines, all system constraints, observed evaluation failures, and deployment trade-offs are documented candidly below.

---

## 1. Evaluation & Dataset Scope Limitations

1. **Moderate Sample Sizes:**
   - The benchmark datasets cover **30 labeled resumes**, **20 labeled job descriptions**, **20 expert ATS ratings**, **30 dual-rated mock interview answers** (150 rubric pairs), **20 skill-matching ablation pairs**, and **20 SUS / 12 roadmap usefulness entries**. While sufficient to reveal structural bottlenecks (such as alias coverage and parser regex over-extraction), these sample sizes are too small for broad population-level statistical generalization.
2. **Pilot User Study Status & Single-Institution Bias:**
   - The current `user_study/pilot_study.json` dataset operates as a pilot benchmark (`pilot_benchmark_and_form_schema`) validating the Brooke (1996) SUS scoring and roadmap usefulness pipelines prior to broader live cohort ingestion. Participants are drawn from a single undergraduate engineering college environment (Pune region), introducing **single-institution and curriculum bias** (CE/IT/CS/ECE students).
3. **No Longitudinal Placement Outcome Study:**
   - CareerForge AI measures intermediate readiness proxies (skill-gap score, ATS rubric compliance, mock interview rubric averages, SUS usability). We have **not** conducted a multi-month longitudinal controlled trial measuring whether users who complete Roadmap 2 achieve statistically higher actual campus placement conversion rates than a control group.

---

## 2. Algorithmic & AI Model Limitations

4. **Resume Parser Sensitivity to Headings and Non-Skill Noise (`F1 = 0.692`):**
   - In deterministic offline mode (`use_llm_fallback=False`), `parse_resume()` achieves high accuracy on contact fields (Email/Phone/CGPA **100%**, Name **96.7%**), but **skills precision drops to 0.5664** because the regex skills extractor absorbs adjacent project descriptions, internship employer names, and section headers as false-positive skills.
   - Conversely, non-standard section headers (e.g., `"COMPETENCIES"` in `resume_05` instead of `"SKILLS"`) or title prefixes ahead of candidate names (`resume_14`) cause extraction misses when LLM fallback is disabled. Complex multi-column PDFs and image-based/scanned PDFs remain challenging without OCR.
5. **Interview Scoring Variability & Deterministic Fallback Limitations:**
   - Offline rule-based answer evaluation shows only **slight unweighted agreement** ($\kappa = 0.0517$) and **fair weighted agreement** ($w\kappa = 0.3403$, MAE = `1.23/10`) with human graders, with negative unweighted $\kappa$ (`-0.0520`) on **technical depth** because length and keyword-count heuristics penalize concise high-signal explanations.
   - Even when live LLM evaluation is active, stochastic sampling across external LLM providers (Groq/Gemini) introduces score run-to-run variability (`temperature > 0`) and prompt sensitivity. Even dual human raters in our ground-truth study achieved only moderate exact agreement ($\kappa = 0.4234$, $w\kappa = 0.7339$), underscoring intrinsic ambiguity in 0–10 rubric grading.
6. **Upward Calibration Bias in ATS Scoring (+7.30 pts):**
   - While system ATS scores correlate strongly with human rankings (Pearson $r = 0.9640$, Spearman $\rho = 0.9602$), the deterministic ATS engine averages **76.05** compared to the human average of **68.75**, largely because rule checks reward section presence and baseline formatting more forgivingly than strict human reviewers checking impact quantification.
7. **Voice & Camera Metrics Are Behavioral Indicators, Not Clinical/Psychometric Assessments:**
   - Browser-side Web Speech API metrics (speaking WPM, filler-word count, assertive vs hedging word ratio) and local MediaPipe/camera indicators (eye contact, framing stability) are assistive coaching signals only. Web Speech API accuracy degrades under background noise, Indian English accents vary across browsers, and camera checks are strictly opt-in proxies—never diagnostic or hiring decisions.

---

## 3. Infrastructure, Coverage & Deployment Constraints

8. **Free-Tier Hosting & Cold-Start Latency:**
   - Our in-process ASGI benchmark (`p50 = 9.03 ms` for `/gap/analyze`, `0%` error at `c=20`) measures warm service compute latency without external network hops. In contrast, deployed free-tier hosting (Render / Railway / Vercel / MongoDB Atlas M0) exhibits **15–30 second cold-start delays** after periods of inactivity, strict RAM caps (~512 MB on Render free instances, tight for PyTorch + Sentence-BERT models unless quantized/lightweight), and free LLM provider TPM/RPM rate limits.
9. **Company DNA Knowledge Base Coverage:**
   - Company-specific round breakdowns, cutoffs, and weighting DNA cover only the seeded catalog of target companies rather than live continuously crawled placement portals. Unlisted companies fall back to generic JD extraction and standard placement templates.
10. **Python Environment Packaging Note:**
    - Uploading multipart PDF/DOCX files directly to `POST /parse/resume` requires `python-multipart` in the FastAPI Python environment; JSON-only analysis endpoints (`/analyze/resume`, `/analyze/skills`, `/gap/analyze`) operate independently even when file-upload middleware is omitted.

