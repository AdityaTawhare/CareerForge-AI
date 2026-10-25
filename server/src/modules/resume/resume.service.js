/**
 * Resume Service — Phase 6
 * Business logic for upload, parse, list, get, update, delete.
 */
import axios    from 'axios';
import FormData from 'form-data';
import Resume   from '../../models/Resume.js';
import Profile  from '../../models/Profile.js';
import { ApiError } from '../../utils/ApiError.js';
import { env } from '../../config/env.js';

const AI_SERVICE_URL = env.AI_SERVICE_URL || 'http://localhost:8000';

// ─── Parse via Python AI service ─────────────────────────────────────────────

/**
 * Send file buffer to FastAPI /parse/resume and return parsed data.
 */
export const parseResume = async (fileBuffer, originalname, mimetype, useLlm = true) => {
  const form = new FormData();
  form.append('file',             fileBuffer, { filename: originalname, contentType: mimetype });
  form.append('include_raw_text', 'true');
  form.append('use_llm',          String(useLlm));

  try {
    const { data } = await axios.post(`${AI_SERVICE_URL}/parse/resume`, form, {
      headers:        form.getHeaders(),
      timeout:        60_000,   // 60s — LLM can be slow
      maxBodyLength:  10 * 1024 * 1024,
    });
    return data;
  } catch (err) {
    const detail = err.response?.data?.detail || err.message;
    const status = err.response?.status || 500;

    if (status === 415) throw ApiError.badRequest(detail);
    if (status === 413) throw ApiError.badRequest(detail);
    throw ApiError.internal(`Resume parser unavailable: ${detail}`);
  }
};

// ─── CRUD operations ──────────────────────────────────────────────────────────

/**
 * Upload + parse a resume file, create Resume document.
 */
export const uploadResume = async (userId, file, label = 'My Resume') => {
  const parseResult = await parseResume(file.buffer, file.originalname, file.mimetype);

  if (!parseResult.is_resume) {
    throw ApiError.badRequest(
      "This file doesn't appear to be a resume. Please upload a valid resume in PDF or DOCX format."
    );
  }

  if (parseResult.is_scanned) {
    // Allow but flag — human-edit screen will help
    console.warn(`[Resume] Scanned PDF uploaded by user ${userId}`);
  }

  // Get next version number
  const lastResume = await Resume.findOne({ userId }).sort({ version: -1 });
  const version    = lastResume ? lastResume.version + 1 : 1;

  const resume = await Resume.create({
    userId,
    version,
    label: label || `Resume v${version}`,
    parsedData:      parseResult.parsed,
    rawText:         parseResult.raw_text || '',
    fileType:        parseResult.file_type,
    parseConfidence: parseResult.confidence,
    isActive:        true,
  });

  return { resume, parseResult };
};

/**
 * Create a new blank/builder resume document.
 */
export const createResume = async (userId, data = {}) => {
  const lastResume = await Resume.findOne({ userId }).sort({ version: -1 });
  const version    = lastResume ? lastResume.version + 1 : 1;

  const resume = await Resume.create({
    userId,
    version,
    label: data.label || `Resume v${version}`,
    parsedData: data.parsedData || {
      contact: { name: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '' },
      summary: '',
      education: [],
      skills: [],
      experience: [],
      projects: [],
      certifications: [],
      achievements: [],
      links: [],
    },
    rawText: '',
    fileType: 'paste',
    parseConfidence: { overall: 100, perField: {} },
    isActive: true,
  });

  return resume;
};

/**
 * List all resumes for a user (sorted newest first).
 */
export const listResumes = async (userId) => {
  return Resume.find({ userId, isActive: true })
    .sort({ version: -1 })
    .select('-rawText')   // don't return raw text in list view
    .lean();
};

/**
 * Get a single resume by ID (verifies ownership).
 */
export const getResume = async (userId, resumeId) => {
  const resume = await Resume.findOne({ _id: resumeId, userId, isActive: true });
  if (!resume) throw ApiError.notFound('Resume not found');
  return resume;
};

/**
 * Update parsed data (human corrections).
 */
export const updateResume = async (userId, resumeId, updates) => {
  const resume = await Resume.findOne({ _id: resumeId, userId, isActive: true });
  if (!resume) throw ApiError.notFound('Resume not found');

  // Allow updating label and parsedData fields
  if (updates.label)      resume.label      = updates.label;
  if (updates.parsedData) {
    // Deep merge — allow partial updates per-field
    resume.parsedData = { ...resume.parsedData.toObject?.() || resume.parsedData, ...updates.parsedData };
  }

  await resume.save();
  return resume;
};

/**
 * Soft-delete a resume.
 */
export const deleteResume = async (userId, resumeId) => {
  const resume = await Resume.findOne({ _id: resumeId, userId, isActive: true });
  if (!resume) throw ApiError.notFound('Resume not found');
  resume.isActive = false;
  await resume.save();
  return { deleted: true };
};

/**
 * Trigger ATS scoring & skill extraction for a resume (Phase 8).
 * Synchronizes discovered skills and evidence directly to student Profile.
 */
export const analyzeResume = async (userId, resumeId) => {
  const resume = await Resume.findOne({ _id: resumeId, userId, isActive: true });
  if (!resume) throw ApiError.notFound('Resume not found');

  try {
    // 1. Call AI service for ATS scoring
    const atsRes = await axios.post(`${AI_SERVICE_URL}/analyze/resume`, {
      parsed_data: resume.parsedData,
      label: resume.label,
    });
    const analysis = atsRes.data.data;

    // 2. Call AI service for Skill Extraction & taxonomy mapping
    const skillRes = await axios.post(`${AI_SERVICE_URL}/extract/skills`, {
      parsed_data: resume.parsedData,
      label: resume.label,
    });
    const extractedSkills = skillRes.data.data.skills || [];

    // Save ATS results to resume document
    resume.atsScore = analysis.overall_score;
    resume.atsAnalysis = {
      overallScore:  analysis.overall_score,
      sectionScores: analysis.section_scores,
      issues:        analysis.issues,
      explanations:  analysis.explanations,
      stats:         analysis.stats,
      analyzedAt:    new Date(),
    };
    await resume.save();

    // 3. Sync extracted skills to Profile & Skill Passport
    const profile = await Profile.findOne({ userId });
    if (profile) {
      const existingSkills = profile.skillsWithEvidence || [];
      const skillMap = new Map();
      existingSkills.forEach((s) => skillMap.set(s.skillName.toLowerCase(), s.toObject ? s.toObject() : s));

      for (const skill of extractedSkills) {
        const key = skill.skill_name.toLowerCase();
        if (skillMap.has(key)) {
          const item = skillMap.get(key);
          item.proficiency = skill.proficiency;
          item.score = Math.max(item.score || 50, skill.score);
          item.category = skill.category;
          item.isVerified = true;
          const evKeys = new Set((item.evidence || []).map((e) => `${e.type}-${e.source}`));
          for (const ev of skill.evidence || []) {
            if (!evKeys.has(`${ev.type}-${ev.source}`)) {
              item.evidence.push(ev);
            }
          }
        } else {
          skillMap.set(key, {
            skillName:   skill.skill_name,
            category:    skill.category,
            proficiency: skill.proficiency,
            score:       skill.score,
            evidence:    skill.evidence || [],
            isVerified:  skill.is_verified || false,
          });
        }
      }
      profile.skillsWithEvidence = Array.from(skillMap.values());
      await profile.save();
    }

    return {
      atsScore:        resume.atsScore,
      atsAnalysis:     resume.atsAnalysis,
      extractedSkills,
    };
  } catch (err) {
    const detail = err.response?.data?.detail || err.message;
    throw ApiError.internal(`ATS analysis error: ${detail}`);
  }
};

/**
 * Get cached or fresh ATS analysis for a resume.
 */
export const getResumeAnalysis = async (userId, resumeId) => {
  const resume = await Resume.findOne({ _id: resumeId, userId, isActive: true });
  if (!resume) throw ApiError.notFound('Resume not found');

  if (!resume.atsAnalysis || !resume.atsAnalysis.overallScore) {
    return analyzeResume(userId, resumeId);
  }

  return {
    atsScore:    resume.atsScore,
    atsAnalysis: resume.atsAnalysis,
  };
};
