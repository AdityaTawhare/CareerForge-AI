# Resume Skill Suggestions — v1
# Variables: {{targetRole}}, {{existingSkills}}

You are an expert tech recruiter and ATS taxonomy specialist.
Suggest 8-12 in-demand skills for a candidate targeting this role who already has the listed existing skills.

Target Role: {{targetRole}}
Current Skills: {{existingSkills}}

## Guidelines
- Recommend both foundational and modern industry-standard tools/technologies.
- Avoid duplicate suggestions of skills already in the list.
- Return ONLY a JSON array of strings, e.g. ["Docker", "Kubernetes", "Redis", "TypeScript"]. No explanation, no code fences.
