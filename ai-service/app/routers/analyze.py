"""
FastAPI Router for Resume Analysis & Skill Extraction (Phase 8).
Endpoints:
  POST /analyze/resume -> Overall ATS scoring, breakdown, issues list, explanations
  POST /extract/skills -> Extraction and taxonomy mapping with proficiency classification
"""

from typing import Dict, Any, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.ats_scorer import analyze_resume_ats
from app.services.skill_extractor import extract_and_map_skills

router = APIRouter()

class ResumeAnalysisRequest(BaseModel):
    parsed_data: Dict[str, Any]
    label: Optional[str] = "My Resume"

@router.post("/resume", summary="Evaluate ATS score and issues for a resume")
async def analyze_resume(req: ResumeAnalysisRequest):
    """
    Evaluates resume against ATS criteria:
    - Format (20%)
    - Keywords (25%)
    - Impact & Metrics (20%)
    - Clarity & Action Verbs (20%)
    - Completeness (15%)
    """
    try:
        result = analyze_resume_ats(req.parsed_data)
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ATS analysis error: {str(e)}")

@router.post("/skills", summary="Extract and map skills with proficiency evidence")
async def extract_skills(req: ResumeAnalysisRequest):
    """
    Extracts skills, maps to taxonomy, calculates proficiency levels and compiles evidence items.
    """
    try:
        skills = extract_and_map_skills(req.parsed_data)
        return {
            "success": True,
            "data": {
                "skills": skills,
                "total_skills": len(skills)
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Skill extraction error: {str(e)}")
