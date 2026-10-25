/**
 * Company Service — Phase 9
 * Business logic for Company DNA: list, get, vote, draft unknown companies.
 */
import Company     from '../../models/Company.js';
import CompanyRound from '../../models/CompanyRound.js';
import { ApiError } from '../../utils/ApiError.js';
import { llmGateway } from '../../llm/gateway.js';

/**
 * List companies with optional search filter.
 */
export const listCompanies = async ({ search = '', limit = 30, offset = 0 } = {}) => {
  const query = search
    ? { name: { $regex: search, $options: 'i' } }
    : {};

  const [companies, total] = await Promise.all([
    Company.find(query)
      .sort({ isVerified: -1, name: 1 })
      .skip(offset)
      .limit(limit)
      .select('-__v')
      .lean(),
    Company.countDocuments(query),
  ]);

  return { companies, total };
};

/**
 * Get full company details with all rounds.
 */
export const getCompany = async (companyId) => {
  const company = await Company.findById(companyId).lean();
  if (!company) throw ApiError.notFound('Company not found');

  const rounds = await CompanyRound.find({ companyId })
    .sort({ roundNumber: 1 })
    .lean();

  return { company, rounds };
};

/**
 * Get company by slug.
 */
export const getCompanyBySlug = async (slug) => {
  const company = await Company.findOne({ slug }).lean();
  if (!company) throw ApiError.notFound('Company not found');

  const rounds = await CompanyRound.find({ companyId: company._id })
    .sort({ roundNumber: 1 })
    .lean();

  return { company, rounds };
};

/**
 * Vote on company data accuracy.
 */
export const voteOnCompany = async (companyId, vote) => {
  if (!['correct', 'incorrect'].includes(vote)) {
    throw ApiError.badRequest('Vote must be "correct" or "incorrect"');
  }

  const field = `votes.${vote}`;
  const company = await Company.findByIdAndUpdate(
    companyId,
    { $inc: { [field]: 1 } },
    { new: true }
  );
  if (!company) throw ApiError.notFound('Company not found');

  return { votes: company.votes };
};

/**
 * Vote on a specific round's accuracy.
 */
export const voteOnRound = async (roundId, vote) => {
  if (!['correct', 'incorrect'].includes(vote)) {
    throw ApiError.badRequest('Vote must be "correct" or "incorrect"');
  }

  const field = `votes.${vote}`;
  const round = await CompanyRound.findByIdAndUpdate(
    roundId,
    { $inc: { [field]: 1 } },
    { new: true }
  );
  if (!round) throw ApiError.notFound('Round not found');

  return { votes: round.votes };
};

/**
 * Search company — if not found in KB, trigger AI draft.
 * Returns company from KB if found, or an AI-drafted unverified draft otherwise.
 */
export const searchOrDraftCompany = async (name, role = 'Software Engineer', userId) => {
  // 1. Try exact or fuzzy match in KB
  const existing = await Company.findOne({ name: { $regex: `^${name.trim()}$`, $options: 'i' } }).lean();
  if (existing) {
    const rounds = await CompanyRound.find({ companyId: existing._id }).sort({ roundNumber: 1 }).lean();
    return { source: 'kb', company: existing, rounds, isDraft: false };
  }

  // 2. Not found — use LLM to draft company DNA
  let draftData = null;
  try {
    const result = await llmGateway.generate({
      promptName: 'company_draft',
      promptVersion: 'v1',
      variables: { company_name: name.trim(), role },
      userId,
      cacheTTL: 86400, // cache for 24h
    });

    // Parse JSON from LLM response
    const raw = typeof result.text === 'string' ? result.text : JSON.stringify(result);
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      draftData = JSON.parse(jsonMatch[0]);
    }
  } catch (err) {
    // LLM failed — return a minimal draft
    draftData = null;
  }

  return {
    source: 'ai_draft',
    company: {
      name: name.trim(),
      description: draftData?.description || `${name} — AI-generated draft. Verify before use.`,
      industry: draftData?.industry || 'Tech',
      typicalRoles: draftData?.typicalRoles || [role],
      eligibility: draftData?.eligibility || { minCgpa: 6.0, branches: ['CSE', 'IT'], noActiveBacklogs: false },
      packageRange: draftData?.packageRange || { min: 0, max: 0, currency: 'LPA' },
      isVerified: false,
      confidence: 'low',
      source: 'ai_draft',
    },
    rounds: draftData?.rounds || [],
    isDraft: true,
  };
};

// ─── Admin CRUD ───────────────────────────────────────────────────────────────

/**
 * Create a new company (admin).
 */
export const createCompany = async (data) => {
  const existing = await Company.findOne({ name: { $regex: `^${data.name?.trim()}$`, $options: 'i' } });
  if (existing) throw ApiError.conflict(`Company "${data.name}" already exists`);

  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const company = await Company.create({ ...data, slug });
  return company;
};

/**
 * Update company (admin).
 */
export const updateCompany = async (companyId, data) => {
  const company = await Company.findByIdAndUpdate(companyId, { $set: data }, { new: true });
  if (!company) throw ApiError.notFound('Company not found');
  return company;
};

/**
 * Create or update a company round (admin).
 */
export const upsertRound = async (companyId, roundData) => {
  const company = await Company.findById(companyId);
  if (!company) throw ApiError.notFound('Company not found');

  const round = await CompanyRound.findOneAndUpdate(
    { companyId, roundNumber: roundData.roundNumber },
    { $set: { companyId, ...roundData } },
    { upsert: true, new: true }
  );
  return round;
};

/**
 * Delete a round (admin).
 */
export const deleteRound = async (roundId) => {
  const round = await CompanyRound.findByIdAndDelete(roundId);
  if (!round) throw ApiError.notFound('Round not found');
  return { deleted: true };
};
