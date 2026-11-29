# CareerForge AI — 3-Minute Viva Demo Script

> **Event:** B.E. Final Year Project Viva  
> **Duration:** 3 minutes (live demo) + Q&A  
> **Demo URL:** Deployed Vercel URL  
> **Demo Credentials:** `demo@careerforge.ai` / `Demo1234!`

---

## Pre-Demo Checklist

- [ ] Open Chrome browser (incognito recommended)
- [ ] Navigate to Vercel deployment URL
- [ ] Check Service Wakeup banner — if present, wait 15–30 seconds
- [ ] Have backup tab open: `demo@careerforge.ai` / `Demo1234!` ready to paste
- [ ] Screen sharing active, resolution 1920×1080

> [!IMPORTANT]
> **Backup Plan (Demo Mode):** If LLM API quota is exhausted during the viva, the platform auto-activates Demo Mode — all AI responses switch to pre-generated realistic fixtures. The demo flow works identically. Mention this proactively: *"The system uses Demo Mode fixtures when API quotas are exhausted — a production-grade feature, not a workaround."*

---

## 0:00 — Opening (10 seconds)

**Say:**  
> "Let me show you CareerForge AI in action. I'll log in as our pre-seeded demo student, Aarav Kulkarni — a final-year B.E. CSE student targeting TCS — and walk through the complete closed-loop journey in 3 minutes."

**Do:** Click `"Fill Demo Student Credentials (demo@careerforge.ai)"` button on `/login` → credentials auto-fill → click **"Sign in"**

---

## 0:10 — Dashboard (20 seconds)

**Say:**  
> "This is the student dashboard. Notice the Journey Progress Bar at the top — Aarav is at stage FINAL_PREP, with the closed-loop journey completed through Mock 2 and Readiness Check. The Career Readiness Score shows 79 out of 100 — READY for TCS Digital."

**Do:** Point to Journey Progress Bar → Point to Readiness Score card (79/100 ✅ READY)

---

## 0:30 — Resume & ATS Analysis (25 seconds)

**Say:**  
> "Aarav uploaded his resume and our Python AI parser extracted his skills and contact details using PyMuPDF, regex heuristics, and LLM enrichment. The ATS engine scores him 78 out of 100 — with Pearson correlation of 0.964 against expert placement officer ratings."

**Do:** Navigate to `/app/resume/analysis` → Show ATS score 78/100 → Show parsed skills list → Briefly show ATS breakdown panel

---

## 1:00 — Company DNA & Gap Report (30 seconds)

**Say:**  
> "Aarav's target company is TCS — 3 rounds: NQT Aptitude, Technical, and HR. Our JD Intelligence parsed TCS's job description with F1 of 0.911 on must-have skills. The Gap Report shows 72% overall match — Aarav has strong DSA and MERN skills, but SQL and Java are gaps. This combines curated skill aliases with SBERT semantic embeddings."

**Do:** Navigate to `/app/target/company` → Show TCS DNA (3 rounds) → Navigate to `/app/gap` → Point to 72% match → Highlight SQL/Java gaps

---

## 1:30 — Roadmap 1 & Completion (20 seconds)

**Say:**  
> "Based on the gap analysis, the system generated Roadmap 1 — targeted learning tasks for SQL, Java, and OS fundamentals. Aarav completed 75% of Roadmap 1 before Mock 1."

**Do:** Navigate to `/app/roadmap` → Show Roadmap 1 (75% progress bar) → Click one completed task to show resource links

---

## 1:50 — Mock Interview: Before & After (30 seconds)

**Say:**  
> "Now the core of the closed-loop — Mock Interview 1 baseline score was 5.9 out of 10, with 168 words per minute and 9 filler words. After Roadmap 2 targeted remediation, Mock 2 improved to 7.9 out of 10 — a plus 2.0 point improvement, with only 136 WPM and 2 filler words. On our Phase 19 benchmark, even the deterministic fallback evaluator achieved weighted Cohen's kappa of 0.340 against human graders."

**Do:** Navigate to `/app/analytics` (or `/app/improvement/compare`) → Show Mock 1 vs Mock 2 side-by-side chart → Point to +2.0 delta → Point to WPM and filler word improvement

---

## 2:20 — Readiness Score (20 seconds)

**Say:**  
> "The final Career Readiness Score is a weighted composite: 20% resume match, 35% technical mock, 20% aptitude, 10% HR, 15% projects. Aarav scores 79 out of 100 — the READY threshold is 75, and every round must individually exceed 60."

**Do:** Navigate to `/app/readiness` → Show CRS formula breakdown table → Highlight 79/100 READY status ✅

---

## 2:40 — AI Coach (10 seconds)

**Say:**  
> "Finally, the AI Coach — a contextual assistant that knows Aarav's gap report and roadmap progress. Here's a saved conversation about TCS Technical prep."

**Do:** Navigate to `/app/coach` → Show saved thread with TCS prep conversation

---

## 2:50 — Closing (10 seconds)

**Say:**  
> "In summary: ATS Pearson r = 0.964, JD must-have F1 = 0.911, hybrid skill match accuracy within 10 points = 85%, SUS usability score 78.62 out of 100 — Grade B Good. 71 core tests pass cleanly across server, client, and Phase 19 suites. Full source code at github.com/AdityaTawhare/CareerForge-AI."

**Do:** Briefly show GitHub URL on screen

---

## Q&A Prep Answers (Quick References)

| Likely Question | Quick Answer |
|----------------|--------------|
| "Why is the score READY at 75?" | Industry benchmark — placement officers consider 75% readiness as competitive |
| "What if LLM quota runs out?" | Demo Mode activates automatically — 16 fixture types preloaded |
| "Why SBERT not TF-IDF?" | SBERT captures semantic equivalence — "JS" ≡ "JavaScript", TF-IDF fails this |
| "How is audio processed?" | 100% browser-side Web Speech API — never uploaded to servers |
| "Can you show the code?" | Yes — github.com/AdityaTawhare/CareerForge-AI |
| "What is wκ = 0.34?" | Weighted Cohen's kappa — Fair agreement with human graders. Human inter-rater baseline is 0.73 |

---

*Demo script prepared for academic viva presentation*  
*Team: Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode*  
*Guide: Prof. Arunadevi Khaple | Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune*

