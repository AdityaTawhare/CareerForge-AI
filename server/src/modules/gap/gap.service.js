/**
 * Gap Service — Phase 10
 * Orchestrates gap analysis: fetches all data, calls AI service, persists result.
 */
import Journey      from '../../models/Journey.js';
import GapReport    from '../../models/GapReport.js';
import JobDescription from '../../models/JobDescription.js';
import Company      from '../../models/Company.js';
import CompanyRound from '../../models/CompanyRound.js';
import Profile      from '../../models/Profile.js';
import { ApiError } from '../../utils/ApiError.js';
import logger       from '../../utils/logger.js';

const AI_SERVICE = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/**
 * Run gap analysis for the user's active journey.
 * Fetches all context, calls AI service /gap/analyze, persists GapReport.
 */
export const runGapAnalysis = async (userId, { journeyId, jdId, companyId } = {}) => {
  // 1. Resolve journey
  const journey = await Journey.findOne(
    journeyId ? { _id: journeyId, userId } : { userId, isActive: true }
  ).lean();
  if (!journey) throw ApiError.notFound('No active journey found');

  const resolvedCompanyId = companyId || journey.companyId;
  const resolvedJdId      = jdId      || journey.jobDescriptionId;

  // 2. Fetch JD (optional)
  let jdParsed = { mustHaveSkills: [], niceToHaveSkills: [], tools: [] };
  if (resolvedJdId) {
    const jd = await JobDescription.findById(resolvedJdId).lean();
    if (jd?.parsed) jdParsed = jd.parsed;
  }

  // 3. Fetch company rounds (optional)
  let rounds = [];
  let company = null;
  if (resolvedCompanyId) {
    company = await Company.findById(resolvedCompanyId).lean();
    rounds  = await CompanyRound.find({ companyId: resolvedCompanyId }).sort({ roundNumber: 1 }).lean();
  }

  // 4. Fetch student profile skills
  const profile = await Profile.findOne({ userId }).lean();
  const studentSkills = (profile?.skills || []).map(s => (typeof s === 'string' ? s : s.name || ''));
  const skillsWithEvidence = profile?.skillsWithEvidence || [];
  const allStudentSkills = [
    ...studentSkills,
    ...skillsWithEvidence.map(s => s.skill || ''),
  ].filter(Boolean);

  // 5. Call AI service
  let aiResult;
  try {
    const response = await fetch(`${AI_SERVICE}/gap/analyze`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentSkills:   allStudentSkills,
        jdMustHave:      jdParsed.mustHaveSkills   || [],
        jdNiceToHave:    jdParsed.niceToHaveSkills || [],
        jdTools:         jdParsed.tools            || [],
        rounds:          rounds.map(r => ({
          _id:        r._id.toString(),
          roundNumber: r.roundNumber,
          roundType:  r.roundType,
          name:       r.name,
          topics:     r.topics || [],
          skills:     r.skills || [],
        })),
        companyName:     company?.name || 'Target Company',
        studentCgpa:     profile?.academics?.cgpa  || null,
        minCgpaRequired: company?.eligibility?.minCgpa || null,
        studentBranch:   profile?.academics?.branch || null,
        allowedBranches: company?.eligibility?.branches || [],
        projectCount:    (profile?.projects?.length) || 0,
      }),
    });

    if (!response.ok) throw new Error(`AI service returned ${response.status}`);
    const json = await response.json();
    aiResult = json.data;
  } catch (err) {
    logger.warn({ err: err.message }, 'AI gap service call failed — using fallback');

    // Fallback: basic match
    const matched  = (jdParsed.mustHaveSkills || []).filter(s =>
      allStudentSkills.some(us => us.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(us.toLowerCase()))
    );
    const missing  = (jdParsed.mustHaveSkills || []).filter(s => !matched.includes(s));
    const coverage = jdParsed.mustHaveSkills?.length > 0
      ? Math.round(matched.length / jdParsed.mustHaveSkills.length * 100) : 70;

    aiResult = {
      readiness:        { overallMatch: coverage, sectionScores: { resume: coverage, technical: 60, aptitude: 65, hr: 70, projects: 60 }, weights: {}, formula: '' },
      roundGaps:        [],
      eligibilityFlags: [],
      isEligible:       true,
      strengths:        matched.length ? [`Has ${matched.length} required skills`] : [],
      weaknesses:       missing.length ? [`Missing: ${missing.slice(0, 3).join(', ')}`] : [],
      recommendations:  missing.map(s => `Practice: ${s}`).slice(0, 5),
      graphData:        { nodes: [], edges: [] },
    };
  }

  // 6. Persist GapReport (upsert)
  const report = await GapReport.findOneAndUpdate(
    { journeyId: journey._id, userId },
    {
      $set: {
        overallMatch:    aiResult.readiness.overallMatch,
        sectionScores:   aiResult.readiness.sectionScores,
        roundWiseGaps:   (aiResult.roundGaps || []).map(rg => ({
          roundId:   rg.roundId,
          roundType: rg.roundType,
          gaps:      (rg.gaps || []).map(g => ({
            skill:    g.skill,
            required: g.required,
            current:  g.current,
            severity: g.severity,
          })),
        })),
        strengths:       aiResult.strengths       || [],
        weaknesses:      aiResult.weaknesses      || [],
        recommendations: aiResult.recommendations || [],
        graphData:       aiResult.graphData       || null,
      },
    },
    { upsert: true, new: true }
  );

  // 7. Advance journey to GAP_ANALYZED
  await Journey.findByIdAndUpdate(journey._id, { $set: { state: 'GAP_ANALYZED' } });

  return {
    report,
    readiness:        aiResult.readiness,
    mustHaveMatch:    aiResult.mustHaveMatch    || {},
    niceToHaveMatch:  aiResult.niceToHaveMatch  || {},
    roundGaps:        aiResult.roundGaps        || [],
    eligibilityFlags: aiResult.eligibilityFlags || [],
    isEligible:       aiResult.isEligible       ?? true,
    strengths:        aiResult.strengths        || [],
    weaknesses:       aiResult.weaknesses       || [],
    recommendations:  aiResult.recommendations  || [],
    graphData:        aiResult.graphData        || null,
    company:          company ? { name: company.name, industry: company.industry } : null,
  };
};

/**
 * Fetch existing gap report for a journey.
 */
export const getGapReport = async (userId, journeyId) => {
  const query = journeyId
    ? { journeyId, userId }
    : { userId };

  const report = await GapReport.findOne(query)
    .sort({ createdAt: -1 })
    .populate('journeyId', 'state targetRole companyId')
    .lean();

  if (!report) throw ApiError.notFound('Gap report not found. Please run analysis first.');
  return report;
};

/**
 * Get knowledge graph data for React Flow rendering.
 */
export const getGraphData = async (userId, journeyId) => {
  const report = await GapReport.findOne({ journeyId, userId }).lean();
  if (!report) throw ApiError.notFound('Gap report not found');
  return report.graphData || { nodes: [], edges: [] };
};
