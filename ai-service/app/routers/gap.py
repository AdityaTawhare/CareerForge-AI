"""
Gap Analysis Router — Phase 10
POST /gap/analyze — Run full gap analysis
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from app.services.gap_analyzer import (
    match_skills,
    analyze_round_gaps,
    compute_readiness,
    build_knowledge_graph,
    normalize_skill,
    skills_overlap,
)

router = APIRouter(prefix="/gap", tags=["Gap Analysis"])


class RoundInput(BaseModel):
    _id:         Optional[str] = None
    roundNumber: int           = 1
    roundType:   str           = "technical"
    name:        Optional[str] = None
    topics:      List[str]     = []
    skills:      List[str]     = []


class GapAnalyzeRequest(BaseModel):
    studentSkills:    List[str]        # from skill passport
    resumeText:       Optional[str]    = ""
    jdMustHave:       List[str]        = []
    jdNiceToHave:     List[str]        = []
    jdTools:          List[str]        = []
    rounds:           List[RoundInput] = []
    companyName:      str              = "Target Company"
    studentCgpa:      Optional[float]  = None
    minCgpaRequired:  Optional[float]  = None
    studentBranch:    Optional[str]    = None
    allowedBranches:  List[str]        = []
    projectCount:     Optional[int]    = 0


@router.post("/analyze")
async def analyze_gap(req: GapAnalyzeRequest):
    """
    Full gap analysis:
    - Taxonomy skill matching (must-have vs student skills)
    - Round-wise gap analysis
    - Eligibility checks (CGPA, branch)
    - Readiness score with transparent formula
    - Knowledge graph data
    """
    student_skills = req.studentSkills

    # 1. Must-have skill match
    must_result = match_skills(student_skills, req.jdMustHave)
    nice_result = match_skills(student_skills, req.jdNiceToHave)
    tool_result = match_skills(student_skills, req.jdTools)

    # Resume match = average of must-have + tools coverage
    resume_match = (must_result["coverage"] * 0.7 + tool_result["coverage"] * 0.3)

    # 2. Round-wise gaps
    rounds_raw = [r.dict() for r in req.rounds]
    round_gaps = analyze_round_gaps(student_skills, rounds_raw)

    # Technical coverage = average over technical rounds
    tech_rounds = [rg for rg in round_gaps if rg["roundType"] in ("technical", "coding", "system_design")]
    technical_coverage = (sum(r["coverage"] for r in tech_rounds) / len(tech_rounds)) if tech_rounds else 50.0

    # Aptitude coverage
    apt_rounds = [rg for rg in round_gaps if rg["roundType"] == "aptitude"]
    aptitude_coverage = (sum(r["coverage"] for r in apt_rounds) / len(apt_rounds)) if apt_rounds else 60.0

    # HR coverage — estimated from soft skills
    soft_skills = ["communication", "leadership", "teamwork", "behavioural", "presentation", "problem solving"]
    soft_result  = match_skills(student_skills, soft_skills)
    hr_coverage  = float(soft_result["coverage"])

    # Project evidence — based on project count
    project_evidence = min(100.0, float((req.projectCount or 0) * 20))

    # 3. Readiness score
    readiness = compute_readiness(
        resume_match,
        technical_coverage,
        aptitude_coverage,
        hr_coverage,
        project_evidence,
    )

    # 4. Eligibility checks
    eligibility_flags = []
    is_eligible = True

    if req.studentCgpa is not None and req.minCgpaRequired is not None:
        if req.studentCgpa < req.minCgpaRequired:
            eligibility_flags.append({
                "type": "cgpa",
                "message": f"CGPA {req.studentCgpa} is below required {req.minCgpaRequired}",
                "severity": "critical",
            })
            is_eligible = False

    if req.studentBranch and req.allowedBranches:
        branch_ok = any(
            req.studentBranch.upper() in b.upper() or b.upper() in req.studentBranch.upper()
            for b in req.allowedBranches
        )
        if not branch_ok:
            eligibility_flags.append({
                "type": "branch",
                "message": f"Branch '{req.studentBranch}' may not be eligible. Allowed: {', '.join(req.allowedBranches)}",
                "severity": "warning",
            })

    # Mandatory skill flags
    for skill in must_result["missing"]:
        eligibility_flags.append({
            "type": "mandatory_skill",
            "message": f"Missing mandatory skill: {skill}",
            "severity": "critical",
        })

    # 5. Strengths & weaknesses
    strengths = []
    weaknesses = []

    for rg in round_gaps:
        if rg["coverage"] >= 75:
            strengths.append(f"Good coverage for {rg['roundName']} ({rg['coverage']}%)")
        elif rg["coverage"] < 50:
            weaknesses.append(f"Weak coverage for {rg['roundName']} ({rg['coverage']}%)")

    if must_result["matched"]:
        strengths.append(f"Has {len(must_result['matched'])} of {len(req.jdMustHave)} required skills")
    if must_result["missing"]:
        weaknesses.append(f"Missing {len(must_result['missing'])} required skills: {', '.join(must_result['missing'][:3])}")

    # 6. Recommendations
    recommendations = []
    for skill in must_result["missing"][:5]:
        recommendations.append(f"Study and practice: {skill}")
    for rg in round_gaps:
        if rg["coverage"] < 60:
            recommendations.append(f"Focus preparation on {rg['roundName']} — only {rg['coverage']}% coverage")

    # 7. Knowledge graph
    graph = build_knowledge_graph(
        student_skills,
        req.jdMustHave + req.jdNiceToHave,
        rounds_raw,
        req.companyName,
    )

    return {
        "success": True,
        "data": {
            "mustHaveMatch":    must_result,
            "niceToHaveMatch":  nice_result,
            "toolMatch":        tool_result,
            "roundGaps":        round_gaps,
            "readiness":        readiness,
            "eligibilityFlags": eligibility_flags,
            "isEligible":       is_eligible,
            "strengths":        strengths[:6],
            "weaknesses":       weaknesses[:6],
            "recommendations":  recommendations[:8],
            "graphData":        graph,
        }
    }
