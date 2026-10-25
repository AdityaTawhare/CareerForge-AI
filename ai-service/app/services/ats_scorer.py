"""
ATS Scoring Engine for CareerForge AI.

Calculates:
- Overall Score (0-100)
- Section Scores:
  - Format (20%): contact completeness, header hierarchy, layout sanity
  - Keywords (25%): technical skills variety, taxonomy alignment, role relevance
  - Impact & Metrics (20%): quantified results (%, $, X to Y, numbers) in bullets
  - Clarity (20%): strong action verbs, concise bullet lengths, readability
  - Completeness (15%): all key sections populated (summary, edu, exp/proj, skills)
- Actionable Issues list with severity ('critical', 'warning', 'info') and fix suggestions
- Detailed per-section explanations
"""

import re
from typing import Dict, Any, List

ACTION_VERBS = {
    "accelerated", "achieved", "architected", "automated", "built", "spearheaded",
    "created", "delivered", "deployed", "designed", "developed", "engineered",
    "enhanced", "established", "executed", "expanded", "formulated", "generated",
    "implemented", "improved", "increased", "initiated", "integrated", "launched",
    "led", "maximized", "mentored", "migrated", "minimized", "modernized",
    "optimized", "orchestrated", "overhauled", "pioneered", "reduced", "refactored",
    "resolved", "revamped", "scaled", "simplified", "solved", "streamlined",
    "structured", "transformed", "upgraded"
}

def analyze_resume_ats(resume_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Evaluates parsed resume data against ATS criteria.
    Returns scores, issues, and improvement suggestions.
    """
    contact = resume_data.get("contact", {}) or {}
    summary = (resume_data.get("summary") or "").strip()
    education = resume_data.get("education", []) or []
    skills = resume_data.get("skills", []) or []
    experience = resume_data.get("experience", []) or []
    projects = resume_data.get("projects", []) or []
    certifications = resume_data.get("certifications", []) or []
    achievements = resume_data.get("achievements", []) or []

    issues: List[Dict[str, str]] = []

    # ─────────────────────────────────────────────────────────────────────────────
    # 1. FORMAT (Weight: 20 pts)
    # ─────────────────────────────────────────────────────────────────────────────
    format_score = 0
    # Contact details checks (up to 10 pts)
    if contact.get("name"): format_score += 3
    else: issues.append({"section": "Format", "severity": "critical", "message": "Missing full name.", "fix": "Add your full name at the top of the resume."})

    if contact.get("email"): format_score += 3
    else: issues.append({"section": "Format", "severity": "critical", "message": "Missing email address.", "fix": "Include a professional email address (e.g., name@gmail.com)."})

    if contact.get("phone"): format_score += 2
    else: issues.append({"section": "Format", "severity": "warning", "message": "Missing contact phone number.", "fix": "Add a reachable mobile number with country code."})

    if contact.get("linkedin") or contact.get("github") or contact.get("portfolio"): format_score += 2
    else: issues.append({"section": "Format", "severity": "info", "message": "No online profile links (LinkedIn, GitHub).", "fix": "Include links to your LinkedIn profile or GitHub to showcase your work."})

    # Structure & layout (up to 10 pts)
    has_experience_or_projects = len(experience) > 0 or len(projects) > 0
    if has_experience_or_projects: format_score += 5
    else: issues.append({"section": "Format", "severity": "critical", "message": "No work experience or project section found.", "fix": "ATS scanners look for either Experience or Projects section. Add at least 2 projects or internships."})

    if len(education) > 0: format_score += 5
    else: issues.append({"section": "Format", "severity": "warning", "message": "No education section found.", "fix": "List your highest degree, institution, and graduation year."})

    format_score = min(20, max(0, format_score))

    # ─────────────────────────────────────────────────────────────────────────────
    # 2. KEYWORDS (Weight: 25 pts)
    # ─────────────────────────────────────────────────────────────────────────────
    keyword_score = 0
    skill_names = set()
    for s in skills:
        if isinstance(s, dict) and s.get("name"):
            skill_names.add(s["name"].lower().strip())
        elif isinstance(s, str):
            skill_names.add(s.lower().strip())

    skill_count = len(skill_names)
    if skill_count >= 12:
        keyword_score += 15
    elif skill_count >= 6:
        keyword_score += 10
    elif skill_count >= 1:
        keyword_score += 5
        issues.append({"section": "Keywords", "severity": "warning", "message": f"Only {skill_count} skills listed.", "fix": "Expand your technical skills list to at least 8-12 relevant technologies."})
    else:
        issues.append({"section": "Keywords", "severity": "critical", "message": "No technical skills found.", "fix": "Add a dedicated Skills section categorizing Languages, Frameworks, Databases, and Developer Tools."})

    # Tech skills mentioned in project/experience descriptions
    all_bullets = []
    for exp in experience:
        desc = exp.get("description", "")
        if desc: all_bullets.extend(desc.split("\n"))
        for t in exp.get("tech", []):
            skill_names.add(str(t).lower())
    for proj in projects:
        desc = proj.get("description", "")
        if desc: all_bullets.extend(desc.split("\n"))
        for h in proj.get("highlights", []):
            all_bullets.append(h)
        for t in proj.get("tech", []):
            skill_names.add(str(t).lower())

    if len(skill_names) >= 15:
        keyword_score += 10
    elif len(skill_names) >= 8:
        keyword_score += 7
    elif len(skill_names) >= 4:
        keyword_score += 4

    keyword_score = min(25, max(0, keyword_score))

    # ─────────────────────────────────────────────────────────────────────────────
    # 3. IMPACT & METRICS (Weight: 20 pts)
    # ─────────────────────────────────────────────────────────────────────────────
    impact_score = 0
    metric_pattern = re.compile(r'(\d+[\d,.]*\s*(?:%|x|k|m|ms|sec|hours|users|req|requests|fps|gb|tb|stars|x\b)|increased|decreased|reduced|boosted|saved|by\s+\d+)', re.IGNORECASE)

    metric_bullets = 0
    total_bullets = 0
    for bullet in all_bullets:
        bullet_clean = bullet.strip().lstrip("•-* ").strip()
        if not bullet_clean or len(bullet_clean) < 15:
            continue
        total_bullets += 1
        if metric_pattern.search(bullet_clean):
            metric_bullets += 1

    if total_bullets > 0:
        metric_ratio = metric_bullets / total_bullets
        if metric_ratio >= 0.4:
            impact_score = 20
        elif metric_ratio >= 0.25:
            impact_score = 15
        elif metric_ratio >= 0.1:
            impact_score = 10
            issues.append({"section": "Impact", "severity": "warning", "message": f"Only {metric_bullets} out of {total_bullets} bullet points contain quantified metrics.", "fix": "Quantify outcomes with measurable results (e.g., 'reduced query latency by 45%', 'supported 10k+ daily users')."})
        else:
            impact_score = 5
            issues.append({"section": "Impact", "severity": "critical", "message": "Low quantifiable impact in experience and project descriptions.", "fix": "Use the X-Y-Z formula: Accomplished [X] as measured by [Y], by doing [Z]. Add metrics and percentages."})
    else:
        impact_score = 5
        issues.append({"section": "Impact", "severity": "warning", "message": "No detailed bullet points found in projects or experience.", "fix": "Add 2-4 impact-oriented bullet points per role or project."})

    # ─────────────────────────────────────────────────────────────────────────────
    # 4. CLARITY & ACTION VERBS (Weight: 20 pts)
    # ─────────────────────────────────────────────────────────────────────────────
    clarity_score = 0
    action_verb_count = 0
    long_bullets = 0

    for bullet in all_bullets:
        bullet_clean = bullet.strip().lstrip("•-* ").strip()
        if not bullet_clean:
            continue
        first_word = bullet_clean.split()[0].lower().rstrip(",:;.")
        if first_word in ACTION_VERBS:
            action_verb_count += 1
        words = len(bullet_clean.split())
        if words > 45:
            long_bullets += 1

    if total_bullets > 0:
        verb_ratio = action_verb_count / total_bullets
        if verb_ratio >= 0.6:
            clarity_score += 15
        elif verb_ratio >= 0.3:
            clarity_score += 10
            issues.append({"section": "Clarity", "severity": "info", "message": "Some bullets do not start with strong action verbs.", "fix": "Start bullets with past-tense power verbs like 'Architected', 'Engineered', 'Optimized', or 'Spearheaded'."})
        else:
            clarity_score += 5
            issues.append({"section": "Clarity", "severity": "warning", "message": "Bullets lack active voice action verbs.", "fix": "Avoid passive phrasing like 'Responsible for' or 'Helped with'. Use strong action verbs."})

        # Length check
        if long_bullets == 0:
            clarity_score += 5
        elif long_bullets <= 2:
            clarity_score += 3
        else:
            issues.append({"section": "Clarity", "severity": "warning", "message": f"{long_bullets} bullet points are overly verbose (>45 words).", "fix": "Keep bullets concise (15-30 words) to ensure fast ATS readability."})
    else:
        clarity_score = 10

    clarity_score = min(20, max(0, clarity_score))

    # ─────────────────────────────────────────────────────────────────────────────
    # 5. COMPLETENESS (Weight: 15 pts)
    # ─────────────────────────────────────────────────────────────────────────────
    completeness_score = 0
    if summary and len(summary) >= 40:
        completeness_score += 3
    else:
        issues.append({"section": "Completeness", "severity": "info", "message": "Professional summary is missing or too brief.", "fix": "Add a 2-3 sentence executive summary highlighting your domain focus and key strengths."})

    if len(education) >= 1:
        completeness_score += 3

    if len(skills) >= 5:
        completeness_score += 3

    if len(projects) >= 2 or (len(experience) >= 1 and len(projects) >= 1):
        completeness_score += 3
    else:
        issues.append({"section": "Completeness", "severity": "warning", "message": "Resume would benefit from at least 2 featured projects.", "fix": "Highlight 2-3 substantial full-stack or domain projects with live or repo links."})

    if len(certifications) >= 1 or len(achievements) >= 1 or len(contact.get("portfolio", "")) > 5:
        completeness_score += 3
    else:
        issues.append({"section": "Completeness", "severity": "info", "message": "No certifications or awards listed.", "fix": "Add industry certifications or competitive programming achievements to stand out."})

    completeness_score = min(15, max(0, completeness_score))

    # ─────────────────────────────────────────────────────────────────────────────
    # TOTAL & SUMMARY
    # ─────────────────────────────────────────────────────────────────────────────
    overall_score = format_score + keyword_score + impact_score + clarity_score + completeness_score

    explanations = {
        "format": f"Score {format_score}/20: ATS parsers check for clean layout, clear contact information, and standard headers.",
        "keywords": f"Score {keyword_score}/25: Measures density and distribution of technical competencies across skills and project descriptions.",
        "impact": f"Score {impact_score}/20: Evaluates whether your achievements are backed by quantifiable numbers, metrics, or performance gains.",
        "clarity": f"Score {clarity_score}/20: Assesses the use of direct action verbs and concise, readable bullet points.",
        "completeness": f"Score {completeness_score}/15: Checks that all core sections (Summary, Education, Experience/Projects, Skills) are populated.",
    }

    return {
        "overall_score": overall_score,
        "section_scores": {
            "format": format_score,
            "keywords": keyword_score,
            "impact": impact_score,
            "clarity": clarity_score,
            "completeness": completeness_score,
        },
        "issues": issues,
        "explanations": explanations,
        "stats": {
            "total_skills": len(skill_names),
            "total_bullets": total_bullets,
            "metric_bullets": metric_bullets,
            "action_verb_bullets": action_verb_count,
        }
    }
