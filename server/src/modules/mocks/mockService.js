/**
 * Mock Interview Service — Phase 13
 * Setup, question generation, evaluation, transcript storage, history.
 */
import MockSession  from '../../models/MockSession.js';
import MockAnswer   from '../../models/MockAnswer.js';
import Question     from '../../models/Question.js';
import Resume       from '../../models/Resume.js';
import Profile      from '../../models/Profile.js';
import Company      from '../../models/Company.js';
import Journey      from '../../models/Journey.js';
import { ApiError } from '../../utils/ApiError.js';
import logger       from '../../utils/logger.js';

const AI_SERVICE = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// ─── Fallback question banks ─────────────────────────────────────────────────

const FALLBACK_TECHNICAL = [
  "Explain the difference between a stack and a queue. When would you use each?",
  "What is the time and space complexity of Quicksort? What's its worst case and when does it occur?",
  "Explain the concept of dynamic programming. Give an example problem.",
  "What is a deadlock in OS? What are the necessary conditions for a deadlock?",
  "Explain normalization in DBMS. What is 3NF?",
  "What is the difference between TCP and UDP?",
  "What is a hash table and how does collision resolution work?",
  "Explain the concept of virtual memory.",
  "What is a binary search tree? What is its average search time?",
  "Explain SOLID principles in OOP.",
];

const FALLBACK_HR = [
  "Tell me about yourself and your technical background.",
  "Describe a challenging project you worked on and how you overcame obstacles.",
  "Where do you see yourself in 5 years?",
  "How do you handle working under tight deadlines?",
  "Tell me about a time you worked in a team with a conflict. How did you resolve it?",
  "What are your greatest technical strengths and weaknesses?",
  "Why do you want to join this company?",
  "Describe a situation where you had to learn a new technology quickly.",
  "How do you stay updated with the latest technology trends?",
  "Tell me about a time you failed and what you learned from it.",
];

const FALLBACK_APTITUDE = [
  "A train travels 240 km at 60 km/h, then 160 km at 80 km/h. What is the average speed for the entire journey?",
  "If A is 30% more efficient than B, and B can complete a task in 20 days, how long does A take?",
  "In how many ways can the letters of the word 'ALGORITHM' be arranged?",
  "Two pipes can fill a tank in 12 hours and 15 hours. Both opened together, then after 5 hours one is closed. How much longer to fill?",
  "A shopkeeper marks up goods by 40% and then offers a 20% discount. What is the net profit percentage?",
  "Find the next term: 3, 8, 15, 24, 35, ?",
  "If PAPER is coded as RCRGZ, how is BRAIN coded?",
  "Probability of getting at least one head when two fair coins are tossed?",
  "X completes 1/3 of work in 5 days. Y completes the rest in 10 days. How long together?",
  "In a group of 40, 25 like cricket, 20 like football, 10 like both. How many like neither?",
];

const FALLBACK_PROJECT = [
  "Walk me through the architecture of your most significant project.",
  "What was the most challenging technical problem you faced in your projects?",
  "Why did you choose this particular tech stack for your project?",
  "How would you scale your project to handle 10x more users?",
  "What would you change if you were to rebuild your project from scratch?",
  "How did you handle authentication and security in your project?",
  "What testing strategies did you use in your project?",
  "Describe the data model for your project and key design decisions.",
];

function getFallbackQuestions(roundType, count = 8) {
  let pool;
  if (roundType === 'technical')  pool = FALLBACK_TECHNICAL;
  else if (roundType === 'hr')    pool = FALLBACK_HR;
  else if (roundType === 'aptitude') pool = FALLBACK_APTITUDE;
  else                            pool = FALLBACK_PROJECT;
  return pool.slice(0, Math.min(count, pool.length)).map((q, i) => ({
    index: i,
    question: q,
    type: roundType,
    source: 'fallback',
  }));
}

// ─── Setup mock session ───────────────────────────────────────────────────────

export const setupMock = async (userId, {
  roundType = 'technical',
  companyId,
  journeyId,
  difficulty = 3,
  duration   = 30,
  questionCount = 8,
  mode = 'standard',
}) => {
  const session = await MockSession.create({
    userId,
    journeyId:    journeyId   || null,
    companyId:    companyId   || null,
    roundType,
    difficulty,
    duration,
    questionCount,
    status:       'setup',
    isFirstMock:  (await MockSession.countDocuments({ userId })) === 0,
  });

  // Pre-generate questions and cache them
  const questions = await generateQuestions(userId, session._id.toString(), {
    roundType, difficulty, questionCount, mode, companyId, journeyId,
  });

  return { session, questions };
};

// ─── Generate questions ───────────────────────────────────────────────────────

export const generateQuestions = async (userId, sessionId, {
  roundType, difficulty, questionCount, mode, companyId, journeyId,
}) => {
  // 1. Get question bank questions (60%)
  const bankCount = Math.floor(questionCount * 0.6);
  const aiCount   = questionCount - bankCount;

  let bankQuestions = [];
  try {
    const typeFilter = roundType === 'aptitude' ? 'aptitude' : roundType === 'hr' ? 'hr' : 'technical';
    bankQuestions = await Question.find({
      type: typeFilter,
      ...(difficulty ? { difficulty: { $lte: difficulty + 1, $gte: Math.max(1, difficulty - 1) } } : {}),
    })
      .select('-correctAnswer')
      .limit(bankCount)
      .lean();
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to fetch bank questions');
  }

  // 2. Project grill mode — use resume data
  if (mode === 'project') {
    const resume = await Resume.findOne({ userId }).lean();
    const projects = resume?.parsed?.projects || [];
    if (projects.length > 0) {
      const projectCtx = projects.slice(0, 3).map(p =>
        `Project: ${p.name || 'Unnamed'}. Tech: ${(p.technologies || []).join(', ')}. Description: ${p.description || ''}`
      ).join('\n');
      try {
        const res = await fetch(`${AI_SERVICE}/mock/generate-questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'project', projectContext: projectCtx, count: questionCount }),
        });
        if (res.ok) {
          const json = await res.json();
          return (json.data?.questions || FALLBACK_PROJECT.slice(0, questionCount)).map((q, i) => ({
            index: i, question: typeof q === 'string' ? q : q.question, type: 'project', source: 'ai',
          }));
        }
      } catch { /* fallback */ }
    }
    return getFallbackQuestions('project', questionCount);
  }

  // 3. Try AI for additional questions (40%)
  let aiQuestions = [];
  try {
    const profile = await Profile.findOne({ userId }).lean();
    const company = companyId ? await Company.findById(companyId).lean() : null;

    const res = await fetch(`${AI_SERVICE}/mock/generate-questions`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roundType,
        difficulty,
        count: aiCount,
        companyName:   company?.name || null,
        studentSkills: (profile?.skills || []).map(s => (typeof s === 'string' ? s : s.name)),
      }),
    });
    if (res.ok) {
      const json = await res.json();
      aiQuestions = (json.data?.questions || []).map(q => ({
        question: typeof q === 'string' ? q : q.question,
        type: roundType,
        source: 'ai',
      }));
    }
  } catch { /* use fallback */ }

  // 4. Mix bank + AI + fallback to reach questionCount
  const combined = [
    ...bankQuestions.map(q => ({ question: q.question, type: q.type, source: 'bank', questionId: q._id })),
    ...aiQuestions,
  ];

  // Fill remaining with fallback
  const fallback = getFallbackQuestions(roundType, questionCount);
  while (combined.length < questionCount) {
    const fb = fallback[combined.length % fallback.length];
    if (fb) combined.push({ ...fb, source: 'fallback' });
    else break;
  }

  return combined.slice(0, questionCount).map((q, i) => ({ ...q, index: i }));
};

// ─── Start session ────────────────────────────────────────────────────────────

export const startSession = async (userId, sessionId) => {
  const session = await MockSession.findOne({ _id: sessionId, userId });
  if (!session) throw ApiError.notFound('Session not found');
  session.status    = 'in_progress';
  session.startedAt = new Date();
  await session.save();
  return session;
};

// ─── Submit answer ────────────────────────────────────────────────────────────

export const submitAnswer = async (userId, sessionId, { questionIndex, question, answer, timeTaken }) => {
  const session = await MockSession.findOne({ _id: sessionId, userId });
  if (!session) throw ApiError.notFound('Session not found');
  if (session.status !== 'in_progress') throw ApiError.badRequest('Session not active');

  // Save raw answer first (evaluation happens at complete)
  const mockAnswer = await MockAnswer.create({
    sessionId:     session._id,
    questionIndex,
    question,
    answer:        answer || '',
    timeTaken:     timeTaken || 0,
  });

  return { saved: true, answerId: mockAnswer._id };
};

// ─── Complete + Evaluate ──────────────────────────────────────────────────────

export const completeSession = async (userId, sessionId) => {
  const session = await MockSession.findOne({ _id: sessionId, userId });
  if (!session) throw ApiError.notFound('Session not found');

  const answers = await MockAnswer.find({ sessionId }).sort({ questionIndex: 1 }).lean();

  // Evaluate each answer via AI
  let totalScore = 0;
  let evaluated  = 0;
  const evalResults = [];

  for (const ans of answers) {
    if (!ans.answer || ans.answer.trim().length < 5) {
      // Skip/incomplete
      evalResults.push({ ...ans, score: 0, feedback: 'No answer provided', improvementTip: 'Attempt every question', modelAnswer: '' });
      continue;
    }

    let evalData = null;
    try {
      const res = await fetch(`${AI_SERVICE}/mock/evaluate-answer`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question:  ans.question,
          answer:    ans.answer,
          roundType: session.roundType,
          difficulty: session.difficulty,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        evalData = json.data;
      }
    } catch { /* use fallback eval */ }

    if (!evalData) {
      // Rule-based fallback scoring
      const wc = ans.answer.split(/\s+/).length;
      const depthScore  = Math.min(10, Math.floor(wc / 20) + 3);
      const structScore = ans.answer.includes('\n') ? 7 : 5;
      const overallScore = Math.round((depthScore + structScore) / 2);

      evalData = {
        scores: { correctness: overallScore, depth: depthScore, structure: structScore, communication: 6, relevance: overallScore },
        overallScore,
        evidenceQuotes: wc > 30 ? ['Good level of detail provided'] : ['Answer could be more detailed'],
        improvementTip: wc < 20 ? 'Expand your answer with specific examples' : 'Add time/space complexity analysis where relevant',
        modelAnswer: 'A strong answer would define the concept clearly, give an example, discuss trade-offs, and mention real-world applications.',
      };
    }

    // Persist evaluation
    await MockAnswer.findByIdAndUpdate(ans._id, {
      $set: {
        score:         evalData.overallScore,
        rubricScores:  evalData.scores,
        feedback:      (evalData.evidenceQuotes || []).join(' | '),
        improvementTip: evalData.improvementTip,
        modelAnswer:   evalData.modelAnswer,
        evidenceQuotes: evalData.evidenceQuotes || [],
      },
    });

    totalScore += evalData.overallScore || 0;
    evaluated++;
    evalResults.push({ ...ans, ...evalData });
  }

  const overallScore = evaluated > 0 ? +(totalScore / evaluated).toFixed(1) : 0;

  // Update session
  await MockSession.findByIdAndUpdate(sessionId, {
    $set: {
      status:       'completed',
      completedAt:  new Date(),
      overallScore,
      overallFeedback: overallScore >= 7 ? 'Strong performance! Focus on depth and examples.' :
                       overallScore >= 5 ? 'Good effort. Work on structuring answers better.' :
                       'Needs improvement. Review fundamentals and practice more.',
      metrics: {
        technical:     session.roundType === 'technical' ? overallScore : null,
        communication: Math.min(10, overallScore + Math.random()),
        confidence:    null,
        relevance:     overallScore,
      },
    },
  });

  return {
    sessionId,
    overallScore,
    totalAnswered: evaluated,
    totalQuestions: answers.length,
    feedback: overallScore >= 7 ? 'Strong performance!' : overallScore >= 5 ? 'Good effort, keep practicing.' : 'Review fundamentals and practice more.',
    answers: evalResults,
  };
};

// ─── Get evaluation ───────────────────────────────────────────────────────────

export const getEvaluation = async (userId, sessionId) => {
  const session = await MockSession.findOne({ _id: sessionId, userId }).lean();
  if (!session) throw ApiError.notFound('Session not found');

  const answers = await MockAnswer.find({ sessionId }).sort({ questionIndex: 1 }).lean();
  return { session, answers };
};

// ─── History ──────────────────────────────────────────────────────────────────

export const getHistory = async (userId, { page = 1, limit = 10, roundType } = {}) => {
  const filter = { userId, status: 'completed' };
  if (roundType) filter.roundType = roundType;

  const sessions = await MockSession
    .find(filter)
    .sort({ completedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  const total = await MockSession.countDocuments(filter);
  return { sessions, total, page, pages: Math.ceil(total / limit) };
};

// ─── Transcript ───────────────────────────────────────────────────────────────

export const getTranscript = async (userId, sessionId) => {
  const session = await MockSession.findOne({ _id: sessionId, userId }).lean();
  if (!session) throw ApiError.notFound('Session not found');
  const answers = await MockAnswer.find({ sessionId }).sort({ questionIndex: 1 }).lean();
  return { session, answers };
};

// ─── Phase 14: Voice & Behaviour Metrics ──────────────────────────────────────

/**
 * Save aggregated speech and camera metrics for a completed session.
 * No raw audio/video is stored — only computed numbers.
 */
export const saveMetrics = async (userId, sessionId, { speechMetrics, cameraMetrics }) => {
  const session = await MockSession.findOne({ _id: sessionId, userId });
  if (!session) throw ApiError.notFound('Session not found');

  if (speechMetrics) {
    session.speechMetrics = {
      wpm:             speechMetrics.wpm             ?? session.speechMetrics?.wpm,
      fillerCount:     speechMetrics.fillerCount      ?? session.speechMetrics?.fillerCount,
      pauseCount:      speechMetrics.pauseCount       ?? session.speechMetrics?.pauseCount,
      avgPauseDuration: speechMetrics.avgPauseDuration ?? session.speechMetrics?.avgPauseDuration,
    };
  }

  if (cameraMetrics) {
    session.cameraMetrics = {
      facePresencePercent: cameraMetrics.facePresencePercent ?? session.cameraMetrics?.facePresencePercent,
      gazeScore:           cameraMetrics.gazeScore            ?? session.cameraMetrics?.gazeScore,
      postureScore:        cameraMetrics.postureScore         ?? session.cameraMetrics?.postureScore,
    };
  }

  await session.save();
  return { speechMetrics: session.speechMetrics, cameraMetrics: session.cameraMetrics };
};

/**
 * Retrieve speech and camera metrics for a session.
 */
export const getMetrics = async (userId, sessionId) => {
  const session = await MockSession.findOne({ _id: sessionId, userId }).lean();
  if (!session) throw ApiError.notFound('Session not found');
  return {
    speechMetrics: session.speechMetrics || null,
    cameraMetrics: session.cameraMetrics || null,
  };
};
