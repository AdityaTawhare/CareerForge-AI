/**
 * JD Service — Phase 9
 * Parse job descriptions via LLM and persist to MongoDB.
 */
import JobDescription from '../../models/JobDescription.js';
import Company        from '../../models/Company.js';
import Journey        from '../../models/Journey.js';
import { ApiError }   from '../../utils/ApiError.js';
import { llmGateway } from '../../llm/gateway.js';

/**
 * Parse raw JD text via LLM Gateway.
 */
export const parseJD = async (userId, rawText) => {
  if (!rawText || rawText.trim().length < 50) {
    throw ApiError.badRequest('Job description text is too short. Please paste the full JD.');
  }

  const result = await llmGateway.generate({
    promptName:    'jd_parser',
    promptVersion: 'v1',
    variables:     { jd_text: rawText.slice(0, 8000) }, // cap input to avoid token overflow
    userId,
    cacheTTL:      0, // no cache — each JD is unique
  });

  // Extract JSON from LLM response
  const raw = typeof result.text === 'string' ? result.text : JSON.stringify(result);
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw ApiError.internal('JD parser returned an unexpected response. Please try again.');
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch {
    throw ApiError.internal('JD parser returned malformed JSON. Please try again.');
  }

  return {
    role:             parsed.role             || 'Software Engineer',
    mustHaveSkills:   parsed.mustHaveSkills   || [],
    niceToHaveSkills: parsed.niceToHaveSkills || [],
    tools:            parsed.tools            || [],
    experienceRange:  parsed.experienceRange  || 'Fresher',
    responsibilities: parsed.responsibilities || [],
    keywords:         parsed.keywords         || [],
    educationReq:     parsed.educationReq     || '',
    otherReq:         parsed.otherReq         || [],
  };
};

/**
 * Save a parsed JD to MongoDB and link to journey.
 */
export const saveJD = async (userId, { companyId, role, rawText, parsed, sourceUrl }) => {
  // Validate company exists
  const company = await Company.findById(companyId);
  if (!company) throw ApiError.notFound('Company not found');

  const jd = await JobDescription.create({
    userId,
    companyId,
    role: role || parsed?.role || 'Software Engineer',
    rawText: rawText || '',
    sourceUrl: sourceUrl || '',
    parsed: parsed || {},
  });

  // Update journey state to JD_ANALYZED if journey exists
  await Journey.findOneAndUpdate(
    { userId, state: { $in: ['RESUME_STAGE', 'PROFILE_READY', 'TARGET_SELECTED'] } },
    {
      $set: {
        companyId:        companyId,
        role:             role || parsed?.role,
        jobDescriptionId: jd._id,
        state:            'JD_ANALYZED',
      },
    }
  );

  return jd;
};

/**
 * Get a saved JD by ID.
 */
export const getJD = async (userId, jdId) => {
  const jd = await JobDescription.findOne({ _id: jdId, userId })
    .populate('companyId', 'name slug industry logoUrl')
    .lean();
  if (!jd) throw ApiError.notFound('Job description not found');
  return jd;
};

/**
 * List all JDs for the current user.
 */
export const listJDs = async (userId) => {
  return JobDescription.find({ userId })
    .sort({ createdAt: -1 })
    .populate('companyId', 'name slug industry logoUrl')
    .select('-rawText')
    .lean();
};
