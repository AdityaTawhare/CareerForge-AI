/**
 * Readiness Service — Phase 16
 * Company Readiness Assessment, Final Prep, Override, Cover Letter
 */
import ReadinessReport from '../../models/ReadinessReport.js';
import MockSession     from '../../models/MockSession.js';
import MockAnswer      from '../../models/MockAnswer.js';
import GapReport       from '../../models/GapReport.js';
import Journey         from '../../models/Journey.js';
import Resume          from '../../models/Resume.js';
import AuditLog        from '../../models/AuditLog.js';
import { ApiError }    from '../../utils/ApiError.js';
import { callLLM }     from '../../llm/gateway.js';
import logger          from '../../utils/logger.js';

// ── Formula weights (configurable) ───────────────────────────────────────────
const FORMULA_WEIGHTS = {
  resumeMatch: 0.20,   // ATS / skill match score
  technical:   0.35,   // mock technical avg
  aptitude:    0.20,   // mock aptitude avg
  hr:          0.10,   // mock HR avg
  projects:    0.15,   // project-based score (from resume)
};

const READY_THRESHOLD      = 75;   // overall ≥ 75
const ROUND_MIN_THRESHOLD  = 60;   // no individual round below 60

// ── Helpers ───────────────────────────────────────────────────────────────────

function computeReadinessScore(components) {
  const { resumeMatch = 0, technical = 0, aptitude = 0, hr = 0, projects = 0 } = components;
  return Math.round(
    resumeMatch * FORMULA_WEIGHTS.resumeMatch * 10 +
    technical   * FORMULA_WEIGHTS.technical   * 10 +
    aptitude    * FORMULA_WEIGHTS.aptitude    * 10 +
    hr          * FORMULA_WEIGHTS.hr          * 10 +
    projects    * FORMULA_WEIGHTS.projects    * 10
  );
}

function buildDecision(overallScore, roundScores) {
  const reasons   = [];
  const nextSteps = [];
  let decision    = 'ready';

  if (overallScore < READY_THRESHOLD) {
    decision = 'not_ready';
    reasons.push(`Overall score ${overallScore}/100 is below the threshold of ${READY_THRESHOLD}.`);
    nextSteps.push('Complete Improvement Roadmap tasks and take Mock 2 to raise your score.');
  }

  for (const rs of roundScores) {
    if (rs.score < ROUND_MIN_THRESHOLD) {
      decision = 'not_ready';
      reasons.push(`${rs.roundType} score ${rs.score.toFixed(0)}/100 is below the minimum of ${ROUND_MIN_THRESHOLD}.`);
      nextSteps.push(`Focus on ${rs.roundType} practice before your interview.`);
    }
  }

  if (decision === 'ready') {
    nextSteps.push('Review your Final Preparation sheet.');
    nextSteps.push('Complete the day-before checklist.');
    nextSteps.push('You are ready to apply and attend interviews!');
  }

  return { decision, reasons, nextSteps };
}

// ── Assess Readiness ──────────────────────────────────────────────────────────

export const assessReadiness = async (userId, { journeyId } = {}) => {
  // Get latest completed mock sessions
  const sessions = await MockSession
    .find({ userId, status: 'completed' })
    .sort({ completedAt: -1 })
    .limit(10)
    .lean();

  // Get latest gap report for resumeMatch
  const gapReport = await GapReport
    .findOne({ userId })
    .sort({ createdAt: -1 })
    .lean();

  // Build round-type averages from mock answers
  const roundMap = {};
  for (const s of sessions) {
    const rt = s.roundType || 'technical';
    if (!roundMap[rt]) roundMap[rt] = { total: 0, count: 0 };
    roundMap[rt].total += s.overallScore || 0;
    roundMap[rt].count += 1;
  }

  const technicalAvg = roundMap['technical']
    ? roundMap['technical'].total / roundMap['technical'].count : 0;
  const aptitudeAvg  = roundMap['aptitude']
    ? roundMap['aptitude'].total / roundMap['aptitude'].count  : 0;
  const hrAvg        = roundMap['hr']
    ? roundMap['hr'].total / roundMap['hr'].count              : 0;

  // Resume match from gap report (0–100)
  const resumeMatch = gapReport?.overallReadinessScore ?? 50;

  // Projects score — estimate from resume parsing completeness
  const resume = await Resume.findOne({ userId }).sort({ createdAt: -1 }).lean();
  const projectsScore = resume?.parsedData?.projects?.length
    ? Math.min(10, resume.parsedData.projects.length * 2) : 5;

  const components = {
    resumeMatch,
    technical:   technicalAvg,
    aptitude:    aptitudeAvg,
    hr:          hrAvg,
    projects:    projectsScore,
  };

  const overallScore = computeReadinessScore(components);

  // Per-round score cards (scale mock scores 0–10 to 0–100)
  const roundScores = Object.entries(roundMap).map(([roundType, v]) => ({
    roundType,
    score: Math.round((v.total / v.count) * 10),
    details: { sessions: v.count },
  }));

  const { decision, reasons, nextSteps } = buildDecision(overallScore, roundScores);

  // Upsert readiness report
  const journey = journeyId
    ? await Journey.findOne({ _id: journeyId, userId })
    : await Journey.findOne({ userId, isActive: true });

  const report = await ReadinessReport.findOneAndUpdate(
    { userId, ...(journey?._id ? { journeyId: journey._id } : {}) },
    {
      userId,
      journeyId:   journey?._id || null,
      overallScore,
      roundScores,
      formulaBreakdown: { ...components, weights: FORMULA_WEIGHTS },
      decision,
      reasons,
      nextSteps,
      threshold:   READY_THRESHOLD,
      overridden:  false,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Update journey state
  if (journey) {
    const nextState = decision === 'ready' ? 'FINAL_PREP' : 'READINESS_CHECK';
    if (journey.state !== 'READY_TO_APPLY') {
      journey.state = nextState;
      journey.readinessScore = overallScore;
      await journey.save();
    }
  }

  return {
    report,
    overallScore,
    decision,
    reasons,
    nextSteps,
    formulaBreakdown: { ...components, weights: FORMULA_WEIGHTS },
    roundScores,
    thresholds: { overall: READY_THRESHOLD, perRound: ROUND_MIN_THRESHOLD },
  };
};

// ── Get Latest ────────────────────────────────────────────────────────────────

export const getLatestReadiness = async (userId) => {
  const report = await ReadinessReport
    .findOne({ userId })
    .sort({ createdAt: -1 })
    .lean();

  if (!report) {
    return {
      assessed: false,
      note: 'No readiness assessment yet. Run an assessment after completing your mocks.',
    };
  }

  return { assessed: true, report };
};

// ── Override ──────────────────────────────────────────────────────────────────

export const overrideReadiness = async (userId, { reason = 'User override' } = {}) => {
  const report = await ReadinessReport.findOne({ userId }).sort({ createdAt: -1 });
  if (!report) throw ApiError.notFound('No readiness report found. Run assessment first.');

  report.decision   = 'ready';
  report.overridden = true;
  report.nextSteps  = ['Override acknowledged. Proceed with caution.', 'Your score was below the recommended threshold.'];
  await report.save();

  // Audit log
  try {
    await AuditLog.create({
      userId,
      action:    'READINESS_OVERRIDE',
      resource:  'ReadinessReport',
      resourceId: report._id,
      details:   { reason, originalScore: report.overallScore, threshold: READY_THRESHOLD },
    });
  } catch (e) {
    logger.warn({ err: e.message }, 'AuditLog write failed (non-fatal)');
  }

  // Update journey
  const journey = await Journey.findOne({ userId, isActive: true });
  if (journey) {
    journey.state = 'READY_TO_APPLY';
    await journey.save();
  }

  return {
    report,
    warning: `You have overridden the readiness check. Your score (${report.overallScore}/100) is below the recommended ${READY_THRESHOLD}. This override has been logged.`,
  };
};

// ── Final Prep ────────────────────────────────────────────────────────────────

const REVISION_TOPICS = {
  technical: [
    'Time & Space Complexity — Big O notation',
    'Arrays, Strings, Two Pointers, Sliding Window',
    'Linked Lists — reversal, cycle detection',
    'Trees — BFS, DFS, LCA, diameter',
    'Graphs — DFS, BFS, Dijkstra, Topological Sort',
    'Dynamic Programming — 0/1 Knapsack, LCS, LIS',
    'Sorting — Merge Sort, Quick Sort, Heap Sort',
    'Hashing — hash maps, collision resolution',
    'OS — Deadlocks, Scheduling, Memory Management',
    'DBMS — Normalization (3NF), ACID, Indexing, Joins',
    'System Design — Load Balancing, Caching, Sharding',
    'OOP — SOLID, Design Patterns (Singleton, Factory, Observer)',
  ],
  hr: [
    'Tell me about yourself — 2-min pitch',
    'STAR method answers for 5 key behavioural questions',
    'Why this company? (research 3 key facts)',
    'Salary expectations (research market rate)',
    'Questions to ask the interviewer',
  ],
  aptitude: [
    'Time & Work, Pipes & Cisterns',
    'Speed, Distance & Time',
    'Profit & Loss, Simple & Compound Interest',
    'Permutations & Combinations, Probability',
    'Logical Reasoning — blood relations, syllogisms',
    'Data Interpretation — bar charts, pie charts',
  ],
};

const DAY_BEFORE_CHECKLIST = [
  { category: 'Documents', items: [
    'Print/save resume (3+ copies)',
    'Govt ID proof (Aadhar/PAN)',
    'Degree certificates / marksheets',
    'Offer letter or joining documents (if any)',
    'Passport-size photos',
  ]},
  { category: 'Logistics', items: [
    'Confirm venue address / Zoom/Teams link',
    'Set alarm 1 hour before',
    'Plan travel route + backup (allow extra 30 min)',
    'Charge laptop and phone fully',
  ]},
  { category: 'Mental Prep', items: [
    'Sleep by 10:30 PM',
    'Revise only key formulas — no new topics',
    'Prepare 1 strong answer for "Tell me about yourself"',
    'Visualise completing the interview confidently',
  ]},
  { category: 'Dress Code', items: [
    'Formal attire ironed and ready',
    'Conservative colours recommended',
    'Shoes polished',
  ]},
];

const TOP_QUESTIONS = {
  technical: [
    'What is the difference between a stack and a queue?',
    'Explain dynamic programming with an example.',
    'What is a deadlock and how do you prevent it?',
    'Explain the ACID properties of a database.',
    'How does a hash table work internally?',
    'Design a URL shortener system.',
    'Explain the difference between TCP and UDP.',
    'What are SOLID principles? Give examples.',
  ],
  hr: [
    'Tell me about yourself.',
    'What are your greatest strengths and weaknesses?',
    'Why do you want to join our company?',
    'Where do you see yourself in 5 years?',
    'Describe a situation where you led a team under pressure.',
  ],
  aptitude: [
    'A train 240m long passes a pole in 24 sec. What is its speed?',
    'Two numbers are in ratio 3:5. Their LCM is 90. Find HCF.',
    'Find the next term: 2, 6, 12, 20, 30, ?',
    'A shopkeeper marks up goods by 25% and gives a 10% discount. Find profit %.',
    'In a class of 60, 35 play cricket, 25 play football, 15 play both. How many play neither?',
  ],
};

export const getFinalPrep = async (userId) => {
  const report = await ReadinessReport.findOne({ userId }).sort({ createdAt: -1 }).lean();
  const journey = await Journey.findOne({ userId, isActive: true }).lean();

  // Determine which round types to focus on
  const weakRounds = (report?.roundScores || [])
    .filter(rs => rs.score < 75)
    .map(rs => rs.roundType);

  const focusTypes = weakRounds.length > 0
    ? weakRounds
    : ['technical', 'hr'];

  const revisionSheet = {};
  const topQuestions  = {};
  for (const rt of ['technical', 'hr', 'aptitude']) {
    revisionSheet[rt] = REVISION_TOPICS[rt] || [];
    topQuestions[rt]  = TOP_QUESTIONS[rt]   || [];
  }

  return {
    readinessScore: report?.overallScore || 0,
    decision:       report?.decision || 'not_ready',
    focusAreas:     focusTypes,
    revisionSheet,
    topQuestions,
    dayBeforeChecklist: DAY_BEFORE_CHECKLIST,
    interviewTimeline: [
      { time: '30 min before', task: 'Arrive / Join waiting room. Deep breaths.' },
      { time: 'Round 1 (Aptitude)', task: '~45–60 min. Manage time: 1 min per question. Skip and return.' },
      { time: 'Round 2 (Technical)', task: '~60–90 min. Think aloud. Write pseudocode first. Test edge cases.' },
      { time: 'Round 3 (HR)', task: '~30–45 min. Use STAR method. Be specific. Ask 2 questions at the end.' },
      { time: 'Post-interview', task: 'Note down questions asked. Send a thank-you email within 24 hours.' },
    ],
  };
};

// ── Cover Letter ──────────────────────────────────────────────────────────────

export const generateCoverLetter = async (userId, { companyName, role, jdSummary, tone = 'professional' } = {}) => {
  if (!companyName || !role) throw ApiError.badRequest('companyName and role are required');

  const resume = await Resume.findOne({ userId }).sort({ createdAt: -1 }).lean();
  const name   = resume?.parsedData?.name || 'Candidate';
  const skills = (resume?.parsedData?.skills || []).slice(0, 6).join(', ');
  const projects = (resume?.parsedData?.projects || []).slice(0, 2).map(p => p.name || p.title).join(' and ');

  const prompt = `Write a ${tone} cover letter for ${name} applying for the role of ${role} at ${companyName}.

Candidate's key skills: ${skills || 'programming, problem-solving, teamwork'}.
Key projects: ${projects || 'web application development'}.
${jdSummary ? `Job requirements summary: ${jdSummary}` : ''}

Requirements:
- 3 paragraphs: opening (excitement + fit), body (skills + projects as evidence), closing (call to action)
- Concise, specific, no filler phrases like "I am writing to express my interest"
- Professional but personable
- Max 250 words
- End with "Sincerely, ${name}"`;

  let coverLetter = '';
  try {
    const result = await callLLM({ prompt, maxTokens: 400 });
    coverLetter = result?.content || result?.text || '';
  } catch (e) {
    logger.warn({ err: e.message }, 'LLM unavailable for cover letter — using template');
  }

  if (!coverLetter) {
    coverLetter = `Dear Hiring Manager,

I am excited to apply for the ${role} position at ${companyName}. With strong skills in ${skills || 'software development'} and hands-on project experience, I am confident I can contribute meaningfully to your team.

During my academic journey, I built ${projects || 'impactful projects'} that strengthened my technical foundation and problem-solving ability. I am passionate about continuous learning and delivering high-quality results.

I would welcome the opportunity to discuss how my background aligns with your team's goals. Thank you for considering my application.

Sincerely,
${name}`;
  }

  return {
    coverLetter,
    metadata: { name, company: companyName, role, generatedAt: new Date().toISOString() },
    disclaimer: 'AI-generated draft — please review and personalise before sending.',
  };
};

