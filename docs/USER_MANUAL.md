# CareerForge AI — User Manual

> **Version:** 1.0 (Phase 20 Final) | **Date:** November 2026  
> **Institution:** Department of Computer Engineering, Zeal College of Engineering and Research, Pune  
> **Demo Credentials:** `demo@careerforge.ai` / `Demo1234!`

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [Resume Upload & Builder](#2-resume-upload--builder)
3. [Target Company Selection](#3-target-company-selection)
4. [JD Intelligence & Company DNA](#4-jd-intelligence--company-dna)
5. [Gap Report & Skill Passport](#5-gap-report--skill-passport)
6. [Placement Roadmap & Learning Hub](#6-placement-roadmap--learning-hub)
7. [Mock Interview Room](#7-mock-interview-room)
8. [Performance Analytics & Improvement Roadmap](#8-performance-analytics--improvement-roadmap)
9. [Final Readiness Score](#9-final-readiness-score)
10. [Job Tracker](#10-job-tracker)
11. [AI Coach](#11-ai-coach)
12. [Mentor Dashboard](#12-mentor-dashboard)
13. [Admin Dashboard](#13-admin-dashboard)
14. [Evaluation Dashboard](#14-evaluation-dashboard)
15. [Account & Settings](#15-account--settings)
16. [Troubleshooting](#16-troubleshooting)

---

## 1. Getting Started

### 1.1 Creating an Account

1. Navigate to the CareerForge AI deployed URL.
2. Click **Sign Up** on the landing page.
3. Enter your **Full Name**, **Email**, and a password (minimum 8 characters, one uppercase, one number).
4. Click **Create Account**. You will be redirected to the Dashboard.

### 1.2 Demo Mode (Instant Preview)

If you want to explore the platform without creating an account:

1. Click **Sign in** on the landing page (`/login`).
2. Click the **"Fill Demo Student Credentials (demo@careerforge.ai)"** button — this pre-fills `demo@careerforge.ai` and `Demo1234!`.
3. Click **Sign in**.
4. You will land on a pre-seeded dashboard for a demo student (Aarav Kulkarni, B.E. CSE, targeting TCS) with the complete closed-loop journey ready to explore.

> [!NOTE]
> When `DEMO_MODE=true` or external LLM quotas are unavailable (`ALLOW_DEMO_FALLBACK=true`), AI endpoints return curated fixture responses. The seeded profile starts with ATS `78/100`, Gap Report `72%`, and Readiness `79/100` (`READY`).

### 1.3 Navigation

| Area | Route / Location |
|------|------------------|
| Dashboard | `/app/dashboard` (Top navbar → CareerForge logo) |
| Journey Progress Bar | Persistent bar below TopBar |
| Mock Interview Room | Left sidebar → Mock Interview (`/app/mock`) |
| Roadmap | Left sidebar → Roadmap (`/app/roadmap`) |
| AI Coach | Left sidebar → AI Coach (`/app/coach`) |
| Settings | Top-right avatar → Settings (`/app/settings`) |

### 1.4 Cold-Start Warning

CareerForge AI's backend API can be hosted on Render's free tier, which sleeps after 15 minutes of inactivity. If `/api/health` takes over 3 seconds or returns `502`/`503`/`504`, `ServiceWakeup` displays:  
**"Service waking up… Free-tier backend instances sleep after 15 minutes of inactivity and usually resume in ~15 seconds."**  
The banner polls `/api/health` and dismisses automatically once the API responds.

---

## 2. Resume Upload & Builder

### 2.1 Uploading a Resume (PDF/DOCX)

1. Navigate to **Resume → Upload** (`/app/resume/upload`).
2. Drag & drop or browse to select your `.pdf` or `.docx` file.
3. Click **Analyze Resume**.
4. The AI parser (`PyMuPDF` + `pdfplumber` + `python-docx` + regex heuristics + optional NER/LLM enrichment) extracts:
   - **Contact info:** Name, Email, Phone
   - **Education:** Degree, Institution, CGPA
   - **Skills:** Technical and soft skills
   - **Experience & Projects**
   - **Achievements & Certifications**

### 2.2 ATS Score

After parsing, the system computes an **ATS (Applicant Tracking System) Score** (0–100) based on:
- Keyword density vs. target JD
- Section completeness (Education, Skills, Projects, Achievements)
- Formatting compliance (bullet points, length, action verbs)

> [!TIP]
> An ATS score above 75 is typically competitive. Use the AI suggestions panel on the right to improve your score.

### 2.3 Resume Builder

If you don't have a resume:

1. Navigate to **Resume → Build**.
2. Fill each section: Personal Info, Education, Skills, Experience, Projects, Achievements.
3. The builder auto-generates STAR-format bullet points using the AI "Rewrite Bullet" and "Suggest Skills" buttons.
4. Click **Download PDF** when satisfied.

### 2.4 Resume Analysis Details

| Metric | Description |
|--------|-------------|
| ATS Score | 0–100; Pearson r=0.964 vs. human expert ratings |
| Skills Extracted | Matched against SkillsTaxonomy (500+ canonical skills) |
| Missing Sections | Checklist of recommended resume sections |
| Improvement Tips | AI-generated bullet rewrites and skill additions |

---

## 3. Target Company Selection

### 3.1 Selecting a Company

1. Navigate to **Company → Select Target**.
2. Browse or search the Company DNA catalog (TCS, Infosys, Capgemini, Wipro, Cognizant, etc.).
3. Click on a company card to view:
   - **Round Breakdown** (NQT/Technical/HR)
   - **Eligibility Criteria** (CGPA cutoff, branch, backlogs)
   - **Package Offered** (CTC)
   - **Hiring Timeline**
4. Click **Set as Target Company** to lock in your selection.

### 3.2 Multiple Companies

You may add up to 3 target companies. Each generates its own JD analysis and gap report.

---

## 4. JD Intelligence & Company DNA

### 4.1 Job Description Analysis

After selecting a company:

1. Navigate to **Company → JD Analysis**.
2. The system automatically fetches the company's latest Job Description from the catalog.
3. The AI JD Parser extracts:
   - **Must-Have Skills** (F1 = 0.911)
   - **Nice-to-Have Skills** (F1 = 0.917)
   - **Round-Specific Requirements** (Aptitude/Technical/HR)
   - **Minimum Eligibility** (CGPA, branches)

### 4.2 Company DNA

The **Company DNA** panel shows the unique hiring fingerprint of your target company:
- Interview round sequence and weighting
- Commonly asked question categories (DSA, OS, DBMS, HR)
- Sample questions from past hiring seasons
- Average offer CTC and bond terms (if any)

> [!IMPORTANT]
> Company DNA is based on verified placement cell data. For companies not in the catalog, the system uses generic JD extraction.

---

## 5. Gap Report & Skill Passport

### 5.1 Generating a Gap Report

1. Navigate to **Gap Analysis → Generate Report** (requires Resume + Target Company).
2. The AI runs SBERT semantic embedding comparison between your resume skills and the JD requirements.
3. Wait 5–10 seconds for the analysis.

### 5.2 Reading the Gap Report

| Section | Description |
|---------|-------------|
| **Overall Match** | % of JD requirements covered (e.g., 72%) |
| **Round-Wise Match** | Aptitude / Technical / HR scores separately |
| **Matched Skills** | Skills you have that align with JD (green) |
| **Missing Skills** | Skills in JD but absent from resume (red) |
| **Weak Skills** | Skills present but with low semantic match (orange) |

### 5.3 Skill Passport

The **Skill Passport** is your persistent skill profile across all companies:
- Color-coded skill proficiency badges
- Improvement history (Roadmap 1 → Roadmap 2)
- Shareable link (for mentors/recruiters)

---

## 6. Placement Roadmap & Learning Hub

### 6.1 Roadmap 1 — Diagnostic Roadmap

After your Gap Report, the system auto-generates **Roadmap 1**:
- Personalized learning tasks targeting your identified gaps
- Each task has: Title, Description, Resource Links, Estimated Hours, Difficulty
- Status: Todo → In Progress → Done

Navigate to **Roadmap → My Roadmap** to view and update task statuses.

### 6.2 Completing Roadmap Tasks

1. Click any task card.
2. Click **Mark In Progress** when you start.
3. Click **Mark Done** when complete.
4. The roadmap progress bar updates in real time.

### 6.3 Learning Hub Resources

Each roadmap task links to curated free resources:
- YouTube playlists (DSA, OS, DBMS)
- GeeksforGeeks articles
- LeetCode problem sets
- Mock aptitude test links

### 6.4 Roadmap 2 — Improvement Roadmap

After **Mock Interview 1**, the system generates **Roadmap 2** targeting weaknesses identified in mock performance. This closes the learning loop.

---

## 7. Mock Interview Room

### 7.1 Starting a Mock Session

1. Navigate to **Mock → Start Interview**.
2. Select Interview Type: **Round 1 (NQT/Aptitude)**, **Round 2 (Technical)**, or **Round 3 (HR)**.
3. Grant microphone permission (optional but recommended for speech metrics).
4. Grant camera permission (optional, strictly for local eye-contact feedback — never uploaded).
5. Click **Begin Session**.

### 7.2 During the Interview

- Questions appear one at a time (AI-generated based on company + round).
- Type your answer in the text area **or** speak your answer (auto-transcribed).
- Real-time feedback shows:
  - **Speaking WPM** (target: 120–160 WPM)
  - **Filler Word Count** ("um", "uh", "like")
  - **Eye Contact Indicator** (camera-based, local only)
- Click **Next Question** to proceed (typically 5–10 questions per session).
- Click **Submit Session** when done.

### 7.3 After the Session

The system evaluates your answers on 5 rubric dimensions:

| Dimension | Weight | Description |
|-----------|--------|-------------|
| Correctness | 30% | Factual accuracy vs. model answer |
| Depth | 25% | Detail and reasoning quality |
| Structure | 15% | Organized, logical flow |
| Communication | 15% | Clarity, grammar, fluency |
| Relevance | 15% | On-topic response |

Final session score: 0–10 (e.g., Mock 1: 5.9/10 → Mock 2: 7.9/10).

> [!NOTE]
> Camera and microphone data is processed entirely in your browser using Web Speech API and MediaPipe. No audio or video is ever uploaded to CareerForge AI servers.

---

## 8. Performance Analytics & Improvement Roadmap

### 8.1 Analytics Dashboard

Navigate to **Analytics → My Performance** to view:
- Mock 1 vs Mock 2 comparison charts
- Per-dimension score evolution (Correctness, Depth, etc.)
- Speaking WPM trend (Mock 1: 168 WPM → Mock 2: 136 WPM — improved pacing)
- Filler word reduction (Mock 1: 9 fillers → Mock 2: 2 fillers)
- Score delta: **+2.0 points** improvement

### 8.2 Closed-Loop Improvement

The platform validates learning through the **Closed-Loop Workflow**:

```
Resume Upload → Gap Analysis → Roadmap 1 → Mock 1 (Baseline)
   ↓                                              ↓
Readiness Score ← Mock 2 (Remedial) ← Roadmap 2 (Targeted Fix)
```

Both mocks use the same rubric, enabling fair before/after comparison.

---

## 9. Final Readiness Score

### 9.1 Score Formula

The **Career Readiness Score (CRS)** is calculated as:

$$CRS = (\text{resumeMatch} \times 20\%) + (\text{technical} \times 35\%) + (\text{aptitude} \times 20\%) + (\text{hr} \times 10\%) + (\text{projects} \times 15\%)$$

| Component | Weight | Source |
|-----------|--------|--------|
| Resume Match | 20% | ATS score vs. target JD |
| Technical Mock | 35% | Mock interview Round 2 score |
| Aptitude Mock | 20% | Mock interview Round 1 score |
| HR Mock | 10% | Mock interview Round 3 score |
| Projects Score | 15% | Resume project quality assessment |

### 9.2 Readiness Thresholds

| Score | Status | Meaning |
|-------|--------|---------|
| ≥ 75 | ✅ READY | Competitive for target company |
| 60–74 | ⚠️ ALMOST READY | Additional practice recommended |
| < 60 | ❌ NOT READY | Significant gaps remain |

Additionally, each individual round score must be ≥ 60 to qualify as READY.

> [!IMPORTANT]
> The demo student (Aarav Kulkarni) scores **79/100 — READY** for TCS.

---

## 10. Job Tracker

### 10.1 Tracking Applications

1. Navigate to **Jobs → My Applications**.
2. Click **Add Application**.
3. Fill: Company, Position, Applied Date, Status, Notes.
4. Update status as you progress: Applied → Shortlisted → Interview → Offered / Rejected.

### 10.2 Application Statuses

| Status | Meaning |
|--------|---------|
| Applied | Application submitted |
| Shortlisted | Resume cleared |
| Interview Scheduled | Date confirmed |
| Offer Received | 🎉 |
| Rejected | Move on — apply elsewhere |

---

## 11. AI Coach

The **AI Coach** is a conversational assistant for personalized guidance.

1. Click the floating **💬 Coach** button (bottom-right).
2. Ask anything: "How should I prepare for TCS Technical Round 2?", "Review my gap report", "What SQL topics should I study?".
3. The coach uses your profile context (company, gap report, roadmap progress) to give relevant, personalized answers.

> [!TIP]
> Coach conversations are saved and can be resumed from **Coach → History**.

---

## 12. Mentor Dashboard

Mentors (faculty/placement officers) have elevated access:

1. Login with a mentor account (role: `mentor` assigned by admin).
2. Navigate to **Mentor → Students**.
3. View all mentee profiles, gap reports, mock scores, and readiness.
4. Add coaching notes visible to the student.
5. Export student readiness report as PDF.

---

## 13. Admin Dashboard

Admins manage the platform:

1. Login with an admin account (role: `admin`).
2. Navigate to **Admin → Dashboard**.
3. Features:
   - **User Management:** View, promote, or deactivate accounts.
   - **Company Catalog:** Add/edit Company DNA entries.
   - **Question Bank:** Manage interview question library.
   - **Analytics:** Platform-wide placement statistics.
   - **Audit Log:** Complete action history for compliance.

---

## 14. Evaluation Dashboard

For research and academic review:

1. Navigate to **Admin → Evaluations**.
2. View inter-rater reliability metrics:
   - Cohen's Kappa (Unweighted and Weighted)
   - MAE vs. human grader scores
   - Per-dimension breakdown

---

## 15. Account & Settings

### 15.1 Profile Settings

Navigate to **Avatar → Profile**:
- Update personal info, college, branch, CGPA
- Change password (requires current password)
- Update target graduation year

### 15.2 Privacy & Data

- **Export My Data:** Download all your data as JSON (GDPR-compliant).
- **Delete Account:** Permanently deletes account and all associated data (requires password confirmation).

### 15.3 Notifications

- In-app notifications for roadmap reminders, mock session reminders, and readiness milestones.
- Navigate to 🔔 icon to view/clear.

---

## 16. Troubleshooting

| Issue | Solution |
|-------|----------|
| "Service waking up" banner | Wait 15–30 seconds; Render free tier cold start |
| Resume parse fails | Ensure PDF is text-based (not scanned/image); try DOCX instead |
| Mock interview no audio | Grant microphone permission in browser settings |
| Camera feedback not showing | Grant camera permission; use Chrome or Firefox |
| AI response is slow | LLM provider may be rate-limited; Demo Mode activates automatically |
| Login fails | Check CAPS LOCK; use "Forgot Password" or try Demo credentials |
| Score not updating | Refresh the page; journey state may need a few seconds to sync |

---

> *CareerForge AI — Turning Engineering Students into Placement-Ready Candidates.*  
> *Built by: Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode | Guide: Prof. Arunadevi Khaple*  
> *Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune*

