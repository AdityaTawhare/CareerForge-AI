# CareerForge AI — Low-Level Design (LLD)

> **Version:** 1.0 | **Date:** November 2026  
> **Document ID:** CF-LLD-2026-001

---

## 1. Introduction

This document details the internal module-level design of CareerForge AI's core subsystems: the LLM Gateway, the Gap Analysis Engine, the Mock Interview evaluation pipeline, the Journey State Machine, and the Career Readiness Score computation.

---

## 2. LLM Gateway — Detailed Design

### 2.1 Module: `server/src/llm/gateway.js`

```mermaid
flowchart TD
    Entry["callLLM(prompt, type, options)\nor generate(type, data, options)"]
    
    Env["Load env:\nALL_PROVIDERS, DEMO_MODE\nPII_MASKING, CACHE_TTL"]
    
    PIICheck{"PII masking\nenabled?"}
    PIIMask["Mask PII:\nReplace names/emails/phones\nwith [PERSON]/[EMAIL]/[PHONE]"]
    
    CacheLookup{"LLMCache\nlookup by hash(type+data)"}
    CacheHit["Return cached\nresponse (TTL check)"]
    
    DemoMode{"DEMO_MODE\n|| process.env.DEMO_MODE === 'true'"}
    LoadFixture["Load from\nllm-fixtures.json\nby type key"]
    
    QuotaCheck["Check QuotaUsage\nfor current hour"]
    QuotaExceeded{"Quota\nexceeded?"}
    
    Provider1["Provider: Gemini 2.5 Flash\nmodel: gemini-2.5-flash-latest\ntemperature: 0.3\nmax_tokens: 2000"]
    P1Call["Gemini API Call\nwith system prompt + user prompt"]
    P1Success{"HTTP 200\n& valid JSON?"}
    
    Provider2["Provider: Groq LLaMA 3 70B\nmodel: llama3-70b-8192\ntemperature: 0.3\nmax_tokens: 2000"]
    P2Call["Groq API Call\nwith messages array"]
    P2Success{"HTTP 200\n& valid JSON?"}
    
    EmergencyFallback["Emergency Demo\nFixture Fallback\n(log warning)"]
    
    SchemaVal["Zod Schema Validation\nper type (resume_analysis,\ngap_analysis, etc.)"]
    ValOK{"Schema\nvalid?"}
    SchemaFix["Attempt JSON repair\n(extract JSON block)"]
    
    UpdateQuota["Increment QuotaUsage\n(provider + hour bucket)"]
    CacheWrite["Write to LLMCache\n(hash → response, TTL)"]
    FeedbackVote["Check FeedbackVote\n(rating < 3 → flag)"]
    Return["Return to caller"]

    Entry --> Env --> PIICheck
    PIICheck -->|yes| PIIMask --> CacheLookup
    PIICheck -->|no| CacheLookup
    CacheLookup -->|hit| CacheHit
    CacheLookup -->|miss| DemoMode
    DemoMode -->|yes| LoadFixture --> Return
    DemoMode -->|no| QuotaCheck --> QuotaExceeded
    QuotaExceeded -->|yes| LoadFixture
    QuotaExceeded -->|no| Provider1 --> P1Call --> P1Success
    P1Success -->|yes| SchemaVal
    P1Success -->|no| Provider2 --> P2Call --> P2Success
    P2Success -->|yes| SchemaVal
    P2Success -->|no| EmergencyFallback --> Return
    SchemaVal --> ValOK
    ValOK -->|yes| UpdateQuota --> CacheWrite --> FeedbackVote --> Return
    ValOK -->|no| SchemaFix --> Return
```

### 2.2 LLM Fixture Types

`server/data/demo-fixtures/llm-fixtures.json` defines **16** fixture types:

| Key | Used By |
|-----|---------|
| `resume_analysis` | Resume analyzer |
| `resume_summary` | Resume builder summary |
| `resume_bullet_rewrite` | Bullet rewrite assistant |
| `resume_star_project` | STAR project generator |
| `resume_suggest_skills` | Skill suggestion |
| `job_description_parse` | JD parser |
| `jd_parser` | JD intelligence |
| `gap_analysis` | Gap report LLM enrichment |
| `improvement_roadmap` | Roadmap 2 task generation |
| `roadmap_generation` | Roadmap 1 task generation |
| `roadmap_generator` | Alternative roadmap key |
| `performance_comparison` | Mock 1 vs Mock 2 analytics |
| `coach_chat` | AI coach response |
| `company_draft` | Company DNA draft |
| `interview_question` | Mock question generation |
| `cover_letter` | Cover letter generation |

### 2.3 PII Masking Algorithm

```
Input: raw prompt string
1. Find all email patterns → replace with [EMAIL]
2. Find all phone patterns (+91-XXXXXXXXXX, 10-digit) → replace with [PHONE]  
3. Find capitalized name sequences (2+ proper nouns) → replace with [PERSON]
4. Find institution names against allow-list → keep (not PII)
Output: masked prompt (sent to external LLM)
Note: masking happens BEFORE sending; original data restored in DB, not from LLM
```

---

## 3. Gap Analysis Engine — Detailed Design

### 3.1 Algorithm

```mermaid
flowchart TD
    Input["Input:\nresume_skills: string[]\njd_requirements: string[]\nround_weights: {aptitude, technical, hr}"]
    
    Encode1["SBERT Encode Resume Skills\n→ R_matrix [n_resume × 384]"]
    Encode2["SBERT Encode JD Requirements\n→ J_matrix [n_jd × 384]"]
    
    Cosine["Pairwise Cosine Similarity\nSIM[i,j] = R[i]·J[j] / (||R[i]|| × ||J[j]||)\nShape: [n_resume × n_jd]"]
    
    MaxSim["For each JD skill j:\nmax_sim[j] = max over i of SIM[i,j]\n(best matching resume skill)"]
    
    AliasCheck["Alias Dictionary Lookup:\ncanonical_skills.json\ne.g. 'JS' → 'JavaScript'\n'ML' → 'Machine Learning'"]
    
    Threshold["Apply threshold T=0.72:\n≥ 0.72 → MATCHED (green)\n0.50–0.71 → WEAK (orange)\n< 0.50 → MISSING (red)"]
    
    RoundScore["Compute Round Scores:\nM_k = Σ(w_ki × sim_ki) for each round k\nAptitude / Technical / HR"]
    
    Overall["Overall Match %:\n(matched_count / total_jd) × 100"]
    
    Output["GapReport:\n- overall_match: 72%\n- matched: [DSA, MERN, Python]\n- missing: [SQL, Java]\n- weak: [OS, CN]\n- round_scores: {aptitude: 68, technical: 71, hr: 85}"]

    Input --> Encode1
    Input --> Encode2
    Encode1 --> Cosine
    Encode2 --> Cosine
    Cosine --> MaxSim
    MaxSim --> AliasCheck
    AliasCheck --> Threshold
    Threshold --> RoundScore
    Threshold --> Overall
    RoundScore --> Output
    Overall --> Output
```

### 3.2 Alias Matching Performance

| Matching Strategy | MAE vs Human | Acc@10 |
|------------------|-------------|--------|
| Exact string | 38.85 pts | — |
| Alias dictionary | 8.80 pts | — |
| SBERT alone | 10.20 pts | — |
| **Hybrid (Alias + SBERT)** | **8.47 pts** | **85%** |

The hybrid approach is the production implementation.

---

## 4. Mock Interview Evaluation Pipeline

### 4.1 Sequence Diagram

```mermaid
sequenceDiagram
    participant Student
    participant MockController
    participant QuestionService
    participant LLMGateway
    participant EvalService
    participant MongoDB

    Student->>MockController: POST /mock/session/start {company, round}
    MockController->>QuestionService: generateQuestions(company, round, count=7)
    QuestionService->>LLMGateway: generate('interview_question', {company, round})
    LLMGateway-->>QuestionService: questions[] JSON
    QuestionService->>MongoDB: Save MockSession + Questions
    MockController-->>Student: {sessionId, questions[]}

    loop For each answer
        Student->>MockController: POST /mock/answer {sessionId, questionId, answer, transcript}
        MockController->>MongoDB: Save MockAnswer {text, transcript, wpm, fillerCount}
        MockController-->>Student: {saved: true}
    end

    Student->>MockController: POST /mock/session/submit {sessionId}
    MockController->>EvalService: evaluateSession(sessionId)
    EvalService->>MongoDB: Fetch all MockAnswers for session
    EvalService->>LLMGateway: generate('interview_question', {answers, rubric})
    LLMGateway-->>EvalService: scores[] {correctness, depth, structure, comm, relevance}
    EvalService->>MongoDB: Save Evaluation records
    EvalService->>MongoDB: Save Metric {totalScore, wpm, fillerCount}
    EvalService->>MongoDB: Update MockSession {status: COMPLETED, overallScore}
    MockController-->>Student: {score, evaluation, metrics}
```

### 4.2 Rubric Scoring Formula

For each answer response $a$:

$$\text{Score}(a) = 0.30 \times R_{\text{correctness}} + 0.25 \times R_{\text{depth}} + 0.15 \times R_{\text{structure}} + 0.15 \times R_{\text{communication}} + 0.15 \times R_{\text{relevance}}$$

Where each $R_m \in [0, 10]$.

Session total score (average over all answers, 0–10).

### 4.3 Offline Fallback Evaluation (Demo Mode)

When LLM unavailable, rule-based evaluator is used:
- **Correctness:** Keyword overlap with model answer (Jaccard similarity × 10)
- **Depth:** Word count score: >100 words → 7, >50 → 5, >20 → 3, else 1
- **Structure:** Presence of connective words ("first", "then", "because") → +1 each (max 10)
- **Communication:** Filler word penalty (−0.5 per filler, min 0)
- **Relevance:** SBERT similarity to question × 10

> [!NOTE]
> Offline fallback scores only fair weighted κ=0.34 vs. human. LLM evaluation (when available) is significantly more accurate.

---

## 5. Journey State Machine

### 5.1 State Transition Logic

```mermaid
stateDiagram-v2
    [*] --> ACCOUNT_CREATED: register()
    ACCOUNT_CREATED --> RESUME_STAGE: uploadResume()
    RESUME_STAGE --> PROFILE_READY: completeProfile()
    PROFILE_READY --> TARGET_SELECTED: selectCompany()
    TARGET_SELECTED --> JD_ANALYZED: parseJD()
    JD_ANALYZED --> GAP_ANALYZED: generateGapReport()
    GAP_ANALYZED --> ROADMAP1_ACTIVE: generateRoadmap1()
    ROADMAP1_ACTIVE --> MOCK1_DONE: completeMock1()
    MOCK1_DONE --> ROADMAP2_ACTIVE: generateRoadmap2()
    ROADMAP2_ACTIVE --> MOCK2_DONE: completeMock2()
    MOCK2_DONE --> READINESS_CHECK: computeReadiness()
    READINESS_CHECK --> FINAL_PREP: readinessGenerated()
    FINAL_PREP --> READY_TO_APPLY: studentConfirms()
    READY_TO_APPLY --> [*]
```

### 5.2 Transition Guards

Each state transition is enforced by the `Journey` Mongoose model's `advanceTo()` method:
- Checks that the current state precedes the target state in the ordered array
- Throws `JourneyStateError` if transition is invalid
- Logs transition to `AuditLog`

---

## 6. Career Readiness Score Computation

### 6.1 Module: `server/src/modules/readiness/readinessService.js`

```mermaid
flowchart TD
    Input["Input: userId, journeyId"]
    
    Fetch["Fetch from MongoDB:\n- Resume (ATS score)\n- GapReport (overall_match)\n- MockSession1 (round1 score)\n- MockSession2 (round2 score)\n- MockSession3 (round3 score)"]
    
    Normalize["Normalize each score to 0–100:\nATS score → resumeMatch (0–100)\nMock1 overall×10 → aptitude (0–100)\nMock2 round2 score×10 → technical (0–100)\nMock2 round3 score×10 → hr (0–100)\nResume project count/quality → projects (0–100)"]
    
    CRS["CRS =\nresumeMatch × 0.20 +\ntechnical × 0.35 +\naptitude × 0.20 +\nhr × 0.10 +\nprojects × 0.15"]
    
    MinCheck["Check per-round minimums:\nAll components ≥ 60?"]
    
    Status{"CRS ≥ 75\nAND all ≥ 60?"}
    Ready["Status: READY ✅"]
    Almost["CRS 60–74: ALMOST_READY ⚠️"]
    NotReady["CRS < 60: NOT_READY ❌"]
    
    SaveReport["Save ReadinessReport:\n{crs, components, status, timestamp}"]
    
    Input --> Fetch --> Normalize --> CRS --> MinCheck --> Status
    Status -->|"CRS ≥ 75 & all ≥ 60"| Ready
    Status -->|"60 ≤ CRS < 75"| Almost
    Status -->|"CRS < 60"| NotReady
    Ready --> SaveReport
    Almost --> SaveReport
    NotReady --> SaveReport
```

### 6.2 Example Computation (Demo Student — Aarav Kulkarni)

From `data/demo-fixtures/demo-readiness-report.json` and `readinessService.js` (`× 10` scaling):

| Component | Score (0–10 scale) | Weight | Contribution (× 10) |
|-----------|--------------------|--------|---------------------|
| Resume Match (`resumeMatch`) | 7.8 | ×0.20 | 15.60 |
| Technical Mock (`technical`) | 8.0 | ×0.35 | 28.00 |
| Aptitude Mock (`aptitude`) | 7.6 | ×0.20 | 15.20 |
| HR Mock (`hr`) | 7.8 | ×0.10 | 7.80 |
| Projects (`projects`) | 8.5 | ×0.15 | 12.75 |
| **CRS Total** | | | **79.35 ≈ 79** |
| **Status** | | | **READY ✅ (`≥ 75`, all rounds `≥ 60`)** |

---

## 7. ATS Scoring Engine

### 7.1 Module: `ai-service/app/services/ats_scorer.py`

```mermaid
flowchart TD
    Input["Input: parsed_resume_data"]
    
    Format["Format (20 pts):\nContact completeness (10)\nEducation + Experience/Projects (10)"]
    
    Keywords["Keywords (25 pts):\nTechnical skill variety & taxonomy"]
    
    Impact["Impact & Metrics (20 pts):\nQuantified results (%, $, numbers) in bullets"]
    
    Clarity["Clarity (20 pts):\nAction verbs & concise bullet length"]
    
    Complete["Completeness (15 pts):\nSummary, Education, Exp/Proj, Skills"]
    
    Total["ATS Score (0–100) =\nFormat + Keywords + Impact + Clarity + Completeness"]
    
    Input --> Format
    Input --> Keywords
    Input --> Impact
    Input --> Clarity
    Input --> Complete
    Format --> Total
    Keywords --> Total
    Impact --> Total
    Clarity --> Total
    Complete --> Total
```

---

## 8. Resume Parser — Detailed Design

### 8.1 Module: `ai-service/app/routers/parse.py`

```mermaid
flowchart TD
    Upload["POST /parse/resume\n(multipart PDF/DOCX)"]
    Extract["File Type Detection:\n.pdf → PyMuPDF fitz.open()\n.docx → python-docx Document()"]
    RawText["Raw Text String"]
    
    spaCy["spaCy en_core_web_sm NER:\nPERSON → name candidate\nORG → institution candidate\nGPE → location candidate"]
    
    RegexFields["Regex Extraction:\nEmail: RFC 5322 pattern\nPhone: +91 or 10-digit\nCGPA: X.XX / X patterns\nLinkedIn/GitHub URLs"]
    
    SectionParser["Section Header Detection:\nKeywords: EDUCATION, SKILLS, EXPERIENCE,\nPROJECTS, ACHIEVEMENTS, CERTIFICATIONS\nSplit text by header → section dict"]
    
    SkillExtract["Skills Extraction:\nMatch against SkillsTaxonomy (500+ skills)\nSBERT similarity to skill names\nFilter by threshold 0.75"]
    
    LLMFallback{"use_llm_fallback\nenabled?"}
    LLMEnrich["LLM enrichment:\nFill missing fields\nNormalize CGPA format\nExtract structured education"]
    
    Output["ParsedResume JSON:\n{name, email, phone, cgpa,\neducation[], skills[],\nprojects[], achievements[],\ncertifications[]}"]

    Upload --> Extract --> RawText
    RawText --> spaCy
    RawText --> RegexFields
    RawText --> SectionParser
    SectionParser --> SkillExtract
    spaCy --> LLMFallback
    RegexFields --> LLMFallback
    SkillExtract --> LLMFallback
    LLMFallback -->|yes| LLMEnrich --> Output
    LLMFallback -->|no| Output
```

---

## 9. Database Schema — Key Model Relationships

### 9.1 Core Reference Pattern

All student data models carry `userId: ObjectId` referencing `User._id` for data isolation and efficient querying. Journey is the master orchestration document linking all student progress:

```
User (1) ──── (1) Profile
User (1) ──── (1) Journey         ← master state machine
User (1) ──── (N) Resume
User (1) ──── (N) GapReport
User (1) ──── (N) Roadmap         ← roadmap1, roadmap2
Roadmap (1) ── (N) RoadmapTask
User (1) ──── (N) MockSession
MockSession (1) ── (N) MockAnswer
MockAnswer (1) ── (1) Evaluation
MockSession (1) ── (1) Metric
User (1) ──── (1) ReadinessReport
User (1) ──── (N) Application
User (1) ──── (N) CoachThread
CoachThread (1) ── (N) CoachMessage (embedded)
Company (1) ── (N) CompanyRound
Company (1) ── (N) JobDescription
```

### 9.2 LLM Cache Schema

```javascript
LLMCache {
  hash: String (index),          // SHA256(type + JSON.stringify(data))
  type: String,                  // 'gap_analysis', 'resume_analysis', etc.
  response: Mixed,               // parsed JSON response
  provider: String,              // 'gemini' | 'groq' | 'demo'
  createdAt: Date (TTL index),   // auto-expire after 24h
  hitCount: Number               // cache effectiveness tracking
}
```

---

## 10. API Error Handling

### 10.1 Error Response Format

All errors follow a consistent envelope:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": [...]
  }
}
```

### 10.2 HTTP Status Codes

| Code | Usage |
|------|-------|
| 200 | Success |
| 201 | Created |
| 400 | Validation error (Zod) |
| 401 | Unauthenticated (no/invalid JWT) |
| 403 | Forbidden (insufficient role) |
| 404 | Resource not found |
| 409 | Conflict (duplicate email, etc.) |
| 429 | Rate limited (LLM quota) |
| 500 | Internal server error |
| 503 | AI service unavailable (cold start) |

---

*Authors: Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode*  
*Guide: Prof. Arunadevi Khaple | Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune*

