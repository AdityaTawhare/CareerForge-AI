"""
Gap Analysis Service — Phase 10
Performs skill gap analysis between student profile and JD requirements.
Uses taxonomy matching + rule-based checks (no heavy ML dependencies).
"""
from typing import List, Dict, Any, Optional
import re


# ─── Readiness Weights (adjustable) ──────────────────────────────────────────
WEIGHTS = {
    "resume_match":         0.25,
    "technical_coverage":   0.25,
    "aptitude_coverage":    0.15,
    "hr_coverage":          0.15,
    "project_evidence":     0.20,
}

# ─── Skill Aliases / Normalization ───────────────────────────────────────────
SKILL_ALIASES: Dict[str, List[str]] = {
    "javascript": ["js", "javascript", "node.js", "nodejs", "react", "reactjs", "vue", "angular"],
    "python":     ["python", "python3", "django", "flask", "fastapi"],
    "java":       ["java", "spring", "spring boot", "springboot", "j2ee"],
    "cpp":        ["c++", "cpp", "c plus plus"],
    "sql":        ["sql", "mysql", "postgresql", "postgres", "oracle db", "database", "dbms"],
    "dsa":        ["dsa", "data structures", "algorithms", "competitive programming", "leetcode"],
    "system_design": ["system design", "hld", "high level design", "distributed systems", "architecture"],
    "lld":        ["lld", "low level design", "oop", "oops", "object oriented", "design patterns"],
    "os":         ["os", "operating system", "operating systems", "linux", "unix"],
    "networking": ["networking", "computer networks", "tcp/ip", "http", "rest api"],
    "git":        ["git", "github", "version control", "gitlab"],
    "docker":     ["docker", "containerization", "kubernetes", "k8s"],
    "aws":        ["aws", "amazon web services", "cloud", "azure", "gcp", "google cloud"],
    "ml":         ["machine learning", "ml", "deep learning", "pytorch", "tensorflow", "sklearn"],
    "react":      ["react", "reactjs", "react.js", "redux", "next.js", "nextjs"],
    "testing":    ["testing", "unit test", "jest", "pytest", "junit", "tdd"],
}


def normalize_skill(skill: str) -> str:
    """Lowercase and strip a skill string."""
    return skill.lower().strip()


def get_canonical(skill: str) -> str:
    """Map a skill to its canonical group if possible."""
    normalized = normalize_skill(skill)
    for canon, aliases in SKILL_ALIASES.items():
        if any(alias in normalized or normalized in alias for alias in aliases):
            return canon
    return normalized


def skills_overlap(skill_a: str, skill_b: str) -> bool:
    """Return True if two skills refer to the same canonical concept."""
    if normalize_skill(skill_a) == normalize_skill(skill_b):
        return True
    canon_a = get_canonical(skill_a)
    canon_b = get_canonical(skill_b)
    if canon_a == canon_b:
        return True
    # substring match
    a = normalize_skill(skill_a)
    b = normalize_skill(skill_b)
    return a in b or b in a


def match_skills(student_skills: List[str], required_skills: List[str]) -> Dict[str, Any]:
    """
    Match student skills against required skills list.
    Returns matched, missing, coverage score (0-100).
    """
    matched  = []
    missing  = []

    for req in required_skills:
        found = any(skills_overlap(req, s) for s in student_skills)
        if found:
            matched.append(req)
        else:
            missing.append(req)

    total    = len(required_skills)
    coverage = round((len(matched) / total * 100) if total > 0 else 100)

    return {
        "matched":  matched,
        "missing":  missing,
        "coverage": coverage,
    }


def severity(required: int, current: int) -> str:
    gap = required - current
    if gap >= 40:  return "critical"
    if gap >= 20:  return "moderate"
    return "minor"


def analyze_round_gaps(student_skills: List[str], rounds: List[Dict]) -> List[Dict]:
    """Per-round gap analysis."""
    round_gaps = []
    for r in rounds:
        topics = r.get("topics", []) + r.get("skills", [])
        result = match_skills(student_skills, topics)
        gaps = []
        for skill in result["missing"]:
            gaps.append({
                "skill":    skill,
                "required": 80,
                "current":  0,
                "severity": "critical",
            })
        for skill in result["matched"]:
            # Matched but may be partial
            gaps.append({
                "skill":    skill,
                "required": 80,
                "current":  75,
                "severity": "minor",
            })
        round_gaps.append({
            "roundId":   str(r.get("_id", "")),
            "roundName": r.get("name", f"Round {r.get('roundNumber', '?')}"),
            "roundType": r.get("roundType", "technical"),
            "coverage":  result["coverage"],
            "gaps":      gaps,
        })
    return round_gaps


def compute_readiness(
    resume_match:       float,
    technical_coverage: float,
    aptitude_coverage:  float,
    hr_coverage:        float,
    project_evidence:   float,
) -> Dict[str, Any]:
    """Compute readiness score with transparent formula."""
    section_scores = {
        "resume":    round(resume_match),
        "technical": round(technical_coverage),
        "aptitude":  round(aptitude_coverage),
        "hr":        round(hr_coverage),
        "projects":  round(project_evidence),
    }
    overall = round(
        resume_match       * WEIGHTS["resume_match"]       +
        technical_coverage * WEIGHTS["technical_coverage"] +
        aptitude_coverage  * WEIGHTS["aptitude_coverage"]  +
        hr_coverage        * WEIGHTS["hr_coverage"]        +
        project_evidence   * WEIGHTS["project_evidence"]
    )
    return {
        "overallMatch":  overall,
        "sectionScores": section_scores,
        "weights":       WEIGHTS,
        "formula":       "ReadinessScore = 0.25×resumeMatch + 0.25×technicalCoverage + 0.15×aptitudeCoverage + 0.15×hrCoverage + 0.20×projectEvidence",
    }


def build_knowledge_graph(
    student_skills: List[str],
    jd_skills: List[str],
    rounds: List[Dict],
    company_name: str,
) -> Dict[str, Any]:
    """Build a simple knowledge graph (nodes + edges) for React Flow."""
    nodes = []
    edges = []
    node_id = 0

    def nid():
        nonlocal node_id
        node_id += 1
        return f"n{node_id}"

    # Company node
    company_nid = nid()
    nodes.append({"id": company_nid, "type": "company", "label": company_name, "data": {"type": "company"}})

    # Round nodes
    for r in rounds:
        rnid = nid()
        nodes.append({"id": rnid, "type": "round", "label": r.get("name", f"Round {r.get('roundNumber')}"), "data": {"roundType": r.get("roundType")}})
        edges.append({"id": f"e{company_nid}-{rnid}", "source": company_nid, "target": rnid, "label": "has_round"})

        # Topic nodes per round
        for topic in (r.get("topics", []))[:4]:  # limit for readability
            tnid = nid()
            covered = any(skills_overlap(topic, s) for s in student_skills)
            nodes.append({"id": tnid, "type": "topic", "label": topic, "data": {"covered": covered}})
            edges.append({"id": f"e{rnid}-{tnid}", "source": rnid, "target": tnid, "label": "tests"})

    # Student skill nodes
    for skill in student_skills[:8]:  # limit
        snid = nid()
        nodes.append({"id": snid, "type": "skill", "label": skill, "data": {"source": "student"}})

    # JD required skills
    for skill in jd_skills[:8]:
        djid = nid()
        covered = any(skills_overlap(skill, s) for s in student_skills)
        nodes.append({"id": djid, "type": "jd_skill", "label": skill, "data": {"covered": covered}})

    return {"nodes": nodes, "edges": edges}
