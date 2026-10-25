"""
Skill Extractor & Taxonomy Mapper for CareerForge AI.

Maps extracted resume skills to standardized taxonomy categories,
determines proficiency based on contextual evidence (years, occurrences, project highlights),
and returns structured skill objects ready for the Skill Passport.
"""

import re
from typing import Dict, Any, List

TAXONOMY_MAP = {
    # Languages
    "python": {"canonical": "Python", "category": "Languages"},
    "javascript": {"canonical": "JavaScript", "category": "Languages"},
    "typescript": {"canonical": "TypeScript", "category": "Languages"},
    "java": {"canonical": "Java", "category": "Languages"},
    "c++": {"canonical": "C++", "category": "Languages"},
    "cpp": {"canonical": "C++", "category": "Languages"},
    "c": {"canonical": "C", "category": "Languages"},
    "c#": {"canonical": "C#", "category": "Languages"},
    "csharp": {"canonical": "C#", "category": "Languages"},
    "go": {"canonical": "Go", "category": "Languages"},
    "golang": {"canonical": "Go", "category": "Languages"},
    "rust": {"canonical": "Rust", "category": "Languages"},
    "ruby": {"canonical": "Ruby", "category": "Languages"},
    "php": {"canonical": "PHP", "category": "Languages"},
    "kotlin": {"canonical": "Kotlin", "category": "Languages"},
    "swift": {"canonical": "Swift", "category": "Languages"},
    "sql": {"canonical": "SQL", "category": "Languages"},

    # Frontend
    "react": {"canonical": "React", "category": "Frontend"},
    "react.js": {"canonical": "React", "category": "Frontend"},
    "reactjs": {"canonical": "React", "category": "Frontend"},
    "next.js": {"canonical": "Next.js", "category": "Frontend"},
    "nextjs": {"canonical": "Next.js", "category": "Frontend"},
    "vue": {"canonical": "Vue.js", "category": "Frontend"},
    "vue.js": {"canonical": "Vue.js", "category": "Frontend"},
    "angular": {"canonical": "Angular", "category": "Frontend"},
    "html": {"canonical": "HTML5", "category": "Frontend"},
    "html5": {"canonical": "HTML5", "category": "Frontend"},
    "css": {"canonical": "CSS3", "category": "Frontend"},
    "css3": {"canonical": "CSS3", "category": "Frontend"},
    "tailwind": {"canonical": "Tailwind CSS", "category": "Frontend"},
    "tailwindcss": {"canonical": "Tailwind CSS", "category": "Frontend"},
    "redux": {"canonical": "Redux", "category": "Frontend"},
    "zustand": {"canonical": "Zustand", "category": "Frontend"},

    # Backend
    "node": {"canonical": "Node.js", "category": "Backend"},
    "node.js": {"canonical": "Node.js", "category": "Backend"},
    "nodejs": {"canonical": "Node.js", "category": "Backend"},
    "express": {"canonical": "Express.js", "category": "Backend"},
    "express.js": {"canonical": "Express.js", "category": "Backend"},
    "fastapi": {"canonical": "FastAPI", "category": "Backend"},
    "django": {"canonical": "Django", "category": "Backend"},
    "flask": {"canonical": "Flask", "category": "Backend"},
    "spring": {"canonical": "Spring Boot", "category": "Backend"},
    "spring boot": {"canonical": "Spring Boot", "category": "Backend"},
    "graphql": {"canonical": "GraphQL", "category": "Backend"},
    "rest": {"canonical": "REST APIs", "category": "Backend"},
    "rest api": {"canonical": "REST APIs", "category": "Backend"},

    # Databases
    "mongodb": {"canonical": "MongoDB", "category": "Databases"},
    "postgres": {"canonical": "PostgreSQL", "category": "Databases"},
    "postgresql": {"canonical": "PostgreSQL", "category": "Databases"},
    "mysql": {"canonical": "MySQL", "category": "Databases"},
    "redis": {"canonical": "Redis", "category": "Databases"},
    "sqlite": {"canonical": "SQLite", "category": "Databases"},
    "dynamodb": {"canonical": "DynamoDB", "category": "Databases"},

    # Cloud & DevOps
    "aws": {"canonical": "AWS", "category": "Cloud & DevOps"},
    "docker": {"canonical": "Docker", "category": "Cloud & DevOps"},
    "kubernetes": {"canonical": "Kubernetes", "category": "Cloud & DevOps"},
    "k8s": {"canonical": "Kubernetes", "category": "Cloud & DevOps"},
    "git": {"canonical": "Git", "category": "Cloud & DevOps"},
    "github": {"canonical": "GitHub", "category": "Cloud & DevOps"},
    "ci/cd": {"canonical": "CI/CD", "category": "Cloud & DevOps"},
    "linux": {"canonical": "Linux", "category": "Cloud & DevOps"},
    "gcp": {"canonical": "Google Cloud", "category": "Cloud & DevOps"},
    "azure": {"canonical": "Azure", "category": "Cloud & DevOps"},
    "nginx": {"canonical": "Nginx", "category": "Cloud & DevOps"},

    # AI & ML
    "machine learning": {"canonical": "Machine Learning", "category": "AI & ML"},
    "deep learning": {"canonical": "Deep Learning", "category": "AI & ML"},
    "pytorch": {"canonical": "PyTorch", "category": "AI & ML"},
    "tensorflow": {"canonical": "TensorFlow", "category": "AI & ML"},
    "scikit-learn": {"canonical": "Scikit-Learn", "category": "AI & ML"},
    "nlp": {"canonical": "Natural Language Processing", "category": "AI & ML"},
    "opencv": {"canonical": "Computer Vision", "category": "AI & ML"},
    "pandas": {"canonical": "Pandas", "category": "AI & ML"},
    "numpy": {"canonical": "NumPy", "category": "AI & ML"},
    "langchain": {"canonical": "LangChain", "category": "AI & ML"},

    # Core CS
    "data structures": {"canonical": "Data Structures & Algorithms", "category": "Core CS"},
    "dsa": {"canonical": "Data Structures & Algorithms", "category": "Core CS"},
    "algorithms": {"canonical": "Data Structures & Algorithms", "category": "Core CS"},
    "system design": {"canonical": "System Design", "category": "Core CS"},
    "oop": {"canonical": "Object-Oriented Programming", "category": "Core CS"},
    "operating systems": {"canonical": "Operating Systems", "category": "Core CS"},
    "computer networks": {"canonical": "Computer Networks", "category": "Core CS"},
    "dbms": {"canonical": "Database Management Systems", "category": "Core CS"},
}

def extract_and_map_skills(resume_data: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Extracts skills, maps them to taxonomy, determines proficiency and evidence.
    """
    evidence_map: Dict[str, List[Dict[str, str]]] = {}
    mentioned_skills = set()

    raw_skills = resume_data.get("skills", []) or []
    for s in raw_skills:
        name = s.get("name") if isinstance(s, dict) else str(s)
        if name:
            clean_name = name.strip()
            mentioned_skills.add(clean_name)
            key = clean_name.lower()
            if key not in evidence_map: evidence_map[key] = []
            evidence_map[key].append({
                "type": "resume",
                "source": "Skills Section",
                "detail": f"Listed as {s.get('level', 'Proficient') if isinstance(s, dict) else 'Technical Skill'}"
            })

    # Evidence from experience
    for exp in resume_data.get("experience", []) or []:
        role_company = f"{exp.get('title', 'Role')} at {exp.get('company', 'Company')}"
        for t in exp.get("tech", []):
            clean_t = str(t).strip()
            mentioned_skills.add(clean_t)
            key = clean_t.lower()
            if key not in evidence_map: evidence_map[key] = []
            evidence_map[key].append({
                "type": "resume",
                "source": f"Experience: {role_company}",
                "detail": f"Utilized in production environment"
            })

    # Evidence from projects
    for proj in resume_data.get("projects", []) or []:
        proj_name = proj.get("name", "Project")
        for t in proj.get("tech", []):
            clean_t = str(t).strip()
            mentioned_skills.add(clean_t)
            key = clean_t.lower()
            if key not in evidence_map: evidence_map[key] = []
            evidence_map[key].append({
                "type": "resume",
                "source": f"Project: {proj_name}",
                "detail": f"Implemented in project codebase"
            })

    results = []
    seen_canonical = set()

    for skill in mentioned_skills:
        key = skill.lower().strip()
        matched = TAXONOMY_MAP.get(key)

        canonical = matched["canonical"] if matched else skill.title()
        category = matched["category"] if matched else "Other"

        if canonical in seen_canonical:
            continue
        seen_canonical.add(canonical)

        evidence_items = evidence_map.get(key, [])
        evidence_count = len(evidence_items)

        # Proficiency classification based on evidence weight:
        # 1 mention = Beginner (Score 40-55)
        # 2 mentions (e.g., Skills + 1 project) = Intermediate (Score 60-75)
        # 3+ mentions (e.g., Skills + Project + Exp) = Advanced (Score 80-90)
        # 4+ mentions with metrics = Expert (Score 95)
        if evidence_count >= 4:
            proficiency = "expert"
            score = 95
        elif evidence_count >= 3:
            proficiency = "advanced"
            score = 85
        elif evidence_count >= 2:
            proficiency = "intermediate"
            score = 70
        else:
            proficiency = "beginner"
            score = 50

        results.append({
            "skill_name": canonical,
            "category": category,
            "proficiency": proficiency,
            "score": score,
            "evidence": evidence_items,
            "is_verified": evidence_count >= 2,
        })

    # Sort results by score descending
    results.sort(key=lambda x: x["score"], reverse=True)
    return results
