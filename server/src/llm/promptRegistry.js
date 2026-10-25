/**
 * Prompt Registry — loads versioned prompt templates from /prompts/*.md files.
 *
 * Each prompt file uses {{variable}} syntax for interpolation.
 * Example: prompts/resume_analysis.v1.md
 */
import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROMPTS_DIR = path.join(__dirname, 'prompts');

// In-memory cache of loaded prompt templates
const _promptCache = new Map();

/**
 * Load and interpolate a prompt template.
 *
 * @param {string} name       - Prompt name (e.g. 'resume_analysis')
 * @param {string} version    - Version (e.g. 'v1')
 * @param {object} variables  - Key→value map for {{variable}} substitution
 * @returns {string}          - Interpolated prompt string
 */
export const loadPrompt = (name, version = 'v1', variables = {}) => {
  const key = `${name}.${version}`;
  let template = _promptCache.get(key);

  if (!template) {
    const filePath = path.join(PROMPTS_DIR, `${name}.${version}.md`);
    if (!fs.existsSync(filePath)) {
      // Fallback: use inline default prompt
      logger.warn({ promptName: name, version }, 'Prompt file not found — using inline fallback');
      template = _getInlineFallback(name, variables);
      return template;
    }
    template = fs.readFileSync(filePath, 'utf-8');
    _promptCache.set(key, template);
    logger.debug({ promptName: name, version }, 'Prompt loaded from file');
  }

  return _interpolate(template, variables);
};

/**
 * Interpolate {{variable}} placeholders in a template string.
 */
const _interpolate = (template, variables) =>
  template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (key in variables) return String(variables[key]);
    logger.warn({ key }, 'Prompt variable not provided — leaving placeholder');
    return `[MISSING: ${key}]`;
  });

/**
 * Inline fallback prompts for when .md files are not yet written.
 * These ensure the gateway never completely fails during development.
 */
const _getInlineFallback = (name, variables) => {
  const fallbacks = {
    resume_analysis: `You are an expert ATS system and career coach. Analyse the resume below and return a structured JSON response.

Resume content:
---
{{resumeText}}
---

Return JSON with:
{
  "skills": ["skill1", "skill2"],
  "experience_years": 0,
  "education": {"degree": "", "field": "", "institution": ""},
  "summary": "",
  "strengths": [],
  "improvements": []
}`,

    job_description_parse: `Parse the job description below and extract structured information.

Job Description:
---
{{jdText}}
---

Return JSON with:
{
  "title": "",
  "company": "",
  "required_skills": [],
  "preferred_skills": [],
  "experience_years": 0,
  "responsibilities": [],
  "qualifications": []
}`,

    gap_analysis: `You are a placement expert. Compare the candidate profile against the target company requirements and identify skill gaps.

Candidate Skills: {{candidateSkills}}
Target Role: {{targetRole}}
Target Company: {{targetCompany}}
Required Skills: {{requiredSkills}}

Return JSON with:
{
  "readiness_score": 0,
  "matched_skills": [],
  "missing_skills": [],
  "partial_skills": [],
  "priority_gaps": [],
  "estimated_prep_weeks": 0
}`,

    interview_question: `Generate {{count}} interview questions for a {{round}} round at {{company}} for a {{role}} position.

Difficulty: {{difficulty}}
Topics: {{topics}}

Return JSON array:
[
  {
    "question": "",
    "type": "technical|behavioural|hr",
    "difficulty": "easy|medium|hard",
    "hints": [],
    "model_answer": ""
  }
]`,
  };

  const template = fallbacks[name] || `Please respond to the following task:\n\n${JSON.stringify(variables, null, 2)}`;
  return _interpolate(template, variables);
};
