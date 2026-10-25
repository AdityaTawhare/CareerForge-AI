# Research Paper Draft: CareerForge AI

**Target Template:** IEEE Standard Two-Column Conference Format (IEEEtran)  
**Proposed Title:** *CareerForge AI: A Closed-Loop, Company-Specific Placement Readiness and Multi-Modal Mock Interview System using Semantic Embeddings and LLMs*  
**Authors:** Abhishek Vishwas Darade, Aditya Ramdas Tawhare, Atharv Uttreshwar Bobe, Bargali Laxman Bansode  
**Guide / Mentor:** Prof. Arunadevi Khaple  
**Institution:** Department of Computer Engineering, Zeal College of Engineering and Research, Pune, India  

---

## Abstract
Campus recruitment drives serve as a critical bridge between academia and industry. However, over 70% of engineering graduates encounter difficulties in technical and initial screening rounds due to generic, disconnected preparation strategies that lack company-specific alignment. Existing solutions operate in silos—providing either keyword-based resume feedback or generic coding questions without context-aware round-by-round assessment. 

In this paper, we propose **CareerForge AI**, an intelligent, closed-loop placement readiness ecosystem. The system integrates automated resume parsing with Sentence-BERT (`all-MiniLM-L6-v2`) semantic embeddings to map student competencies against real Job Descriptions (JDs) and a curated **Company DNA Knowledge Base**. Unlike traditional one-shot testing portals, CareerForge AI introduces a two-roadmap closed-loop learning paradigm: generating a diagnostic placement roadmap, administering AI-orchestrated multi-modal mock interviews, diagnosing specific weaknesses through structured rubric scoring, and outputting an iterative remediation roadmap. Speech pacing and gaze metrics are computed locally in-browser via the Web Speech API and MediaPipe, ensuring complete candidate privacy. Finally, an explainable Career Readiness Score ($0 \le S \le 100$) provides quantitative clarity on candidate readiness before real interviews.

**Index Terms—** Placement Readiness, Natural Language Processing, Sentence-BERT, Large Language Models, AI Mock Interviews, Skill Gap Detection, Closed-Loop Learning.

---

## I. Introduction
Campus recruitment is the primary employment gateway for undergraduate engineering students. Despite substantial technical coursework, students often fail placement interviews due to two fundamental hurdles:
1. **Lack of Target Specificity:** Preparation is rarely tailored to specific recruitment patterns of target companies (e.g., TCS vs. Google vs. Capgemini).
2. **Evaluation Incoherence:** Tools for resume improvement, aptitude practice, and mock interviews are disjointed, failing to correlate identified resume deficiencies with interview performance.

Existing commercial platforms either charge exorbitant subscription fees or rely on superficial keyword matching (TF-IDF) that fails to capture semantic competence. Furthermore, conventional mock interview applications produce one-time scores with no structured remedial roadmap or empirical proof of progress.

To address these limitations, we present **CareerForge AI**. The key contributions of this paper are:
- **Semantic Multi-Round Gap Detection:** Utilizing Sentence-BERT to detect semantic skill deficiencies broken down by hiring rounds (Aptitude, Technical, and Behavioral/HR).
- **Two-Roadmap Closed-Loop Architecture:** A systematic remediation mechanism that contrasts baseline diagnostic performance against post-remedial performance.
- **Privacy-Preserving Edge Perception:** Real-time speech transcription and facial confidence estimation processed entirely in the browser, eliminating video uploads to cloud servers.
- **Explainable Career Readiness Benchmark:** A deterministic, multi-dimensional metric quantifying placement readiness.

---

## II. Related Work & Research Gap Analysis

| Author & Year | System / Methodology | Identified Research Gaps | CareerForge AI Solution |
|---|---|---|---|
| **Behera et al. (2026)** | AI Resume Analyzer (NER, TF-IDF + Cosine Similarity) | Designed strictly for recruiter screening; lacks candidate preparation and mock interviews. | Student-centric platform with round-wise readiness and simulated interview rooms. |
| **Nayak et al. (2025)** | AI TalentSuite (NLP categorizer + video mock + facial exam proctoring) | No company-specific JD mapping; computationally heavy proctoring; no iterative roadmap. | Tailored to verified Company DNA; lightweight browser proctoring; closed-loop remediation. |
| **Nandi et al. (2025)** | Sankalp (SBERT + rule engine + RL feedback + Knowledge Graph) | Broad career counseling; lacks recruitment round breakdown and speech evaluation. | Granular round decomposition; in-browser speech metrics (WPM, filler words, VADER tone). |
| **Ashrafi et al. (2023)** | Career-gAIde (CNN salary predictor + book recommendation) | Targeted at mid-career switchers; static book lists; lacks dynamic interview practice. | College campus placement focus; curated free interactive roadmaps and live practice links. |

---

## III. Proposed System Architecture
The proposed system architecture is organized into five modular tiers:

1. **Presentation Tier (React 18 & Vite):** An interactive responsive interface providing an ATS-compliant resume builder, round-wise gap visualizers, and privacy-first audio/video capture.
2. **API Gateway & Orchestration (Node.js & Express):** Manages Role-Based Access Control (RBAC) across Students, Mentors, and Placement Officers, driven by a 13-state deterministic journey engine.
3. **AI & NLP Microservice (Python FastAPI):** Handles document parsing via PyMuPDF, entity extraction with spaCy, and semantic vector similarity using Sentence-BERT.
4. **LLM Orchestration Gateway:** Multi-provider failover routing between Google Gemini 2.5 Flash and Groq Cloud LLaMA 3 70B with schema validation and response caching.
5. **Persistence Tier (MongoDB Atlas):** Hosts 26 indexed collections, Atlas Vector Search indexes, and the Company DNA Knowledge Base.

---

## IV. Mathematical Formulation & Methodology

### A. Semantic Skill Gap Analysis
Given a student resume vector $\mathbf{r} \in \mathbb{R}^d$ and a target job description vector $\mathbf{j} \in \mathbb{R}^d$ generated using Sentence-BERT (`all-MiniLM-L6-v2`), the semantic similarity score is defined as:
$$\text{Sim}(\mathbf{r}, \mathbf{j}) = \frac{\mathbf{r} \cdot \mathbf{j}}{\|\mathbf{r}\|_2 \|\mathbf{j}\|_2}$$

For each recruitment round $k \in \{\text{Aptitude}, \text{Technical}, \text{HR}\}$, the round match score $M_k$ is computed by aggregating normalized skill similarity vectors against round-specific required proficiencies $W_k$:
$$M_k = \sum_{i=1}^{n_k} w_{k,i} \cdot \text{Sim}(\mathbf{r}_{s_i}, \mathbf{j}_{s_i})$$

### B. Career Readiness Score Formulation
The composite Career Readiness Score $CRS \in [0, 100]$ is computed as a weighted sum of four verified performance indices:
$$CRS = (0.30 \times S_{\text{resume}}) + (0.25 \times S_{\text{aptitude}}) + (0.30 \times S_{\text{technical\_mock}}) + (0.15 \times S_{\text{hr\_mock}})$$
Where each sub-score is normalized in the range $[0, 100]$.

### C. Objective Interview Rubric Scoring
Candidate responses during AI mock sessions are transcribed and evaluated across five orthogonal dimensions:
$$\text{Score}_{\text{mock}} = \sum_{m \in D} \lambda_m \cdot R_m(\text{transcript}, \text{rubric})$$
Where dimensions $D = \{\text{Correctness } (30\%), \text{Depth } (25\%), \text{Structure } (15\%), \text{Communication } (15\%), \text{Relevance } (15\%)\}$.

---

## V. Experimental Results & Performance Evaluation
*(To be completed during Stage-II user study and test execution)*

1. **Parser Precision, Recall, and F1-Score:** Evaluated over 100 labeled undergraduate engineering resumes.
2. **AI-Human Evaluator Agreement:** Inter-rater reliability evaluated via Cohen's Kappa ($\kappa$) comparing AI rubric evaluations with senior faculty placement scores.
3. **Closed-Loop Improvement Delta:** Comparative evaluation measuring performance score gains between baseline Diagnostic Mock ($M_1$) and Remedial Mock ($M_2$).
4. **System Usability Scale (SUS):** Usability evaluation conducted with a sample of 30 final-year engineering students.

---

## VI. Conclusion & Future Work
CareerForge AI provides a novel, closed-loop placement readiness platform that bridges the disconnect between student resumes and multi-round campus hiring standards. By integrating SBERT semantic gap mapping, privacy-preserving in-browser speech analytics, and iterative remediation roadmaps, the platform equips students with transparent, verifiable interview confidence. Future work includes expanding automated multi-language mock support and integrating live campus drive scheduling feeds.

---

## References
1. S. Behera, S. K. Swain, and S. R. Swain, "AI Resume Analyzer and Career Recommendation System," *Int. J. Sci. Strat. Manag. Technol.*, vol. 2, no. 6, 2026.
2. R. S. Nayak et al., "AI TalentSuite – Resume Enhancement, Interview Preparing and Exam Monitoring System," in *Proc. IEEE WorldSUAS*, 2025.
3. S. Nandi et al., "Sankalp: AI-Powered Career Guidance System," *IEEE Access*, vol. 13, pp. 202376–202394, 2025.
4. S. Ashrafi et al., "Efficient Resume-Based Re-Education for Career Recommendation," *IEEE Access*, vol. 11, pp. 124350–124367, 2023.
5. N. Reimers and I. Gurevych, "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks," in *Proc. EMNLP*, 2019.
6. C. J. Hutto and E. Gilbert, "VADER: A Parsimonious Rule-based Model for Sentiment Analysis," in *Proc. ICWSM*, 2014.
