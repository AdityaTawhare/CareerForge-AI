/**
 * Analytics Service — Phase 15
 * Performance dashboard, weakness ranking, mock comparison, improvement loop logic.
 *
 * Uses real mock session data from MongoDB.
 * Falls back to safe demo data when no sessions exist yet.
 */
import MockSession  from '../../models/MockSession.js';
import MockAnswer   from '../../models/MockAnswer.js';
import Roadmap      from '../../models/Roadmap.js';
import { ApiError } from '../../utils/ApiError.js';
import { callLLM }  from '../../llm/gateway.js';
import logger       from '../../utils/logger.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Extract per-topic scores from an array of MockAnswers.
 * Groups answers by question type (technical, hr, aptitude) and averages scores.
 */
function aggregateTopicScores(answers) {
  const groups = {};
  for (const a of answers) {
    const topic = a.type || a.questionType || 'general';
    if (!groups[topic]) groups[topic] = { total: 0, count: 0 };
    if (typeof a.score === 'number') {
      groups[topic].total += a.score;
      groups[topic].count += 1;
    }
    // Also check rubricScores sub-dimensions
    if (a.rubricScores) {
      for (const [dim, val] of Object.entries(a.rubricScores)) {
        const key = `${topic}:${dim}`;
        if (!groups[key]) groups[key] = { total: 0, count: 0 };
        if (typeof val === 'number') {
          groups[key].total += val;
          groups[key].count += 1;
        }
      }
    }
  }
  return Object.fromEntries(
    Object.entries(groups).map(([k, v]) => [k, v.count > 0 ? +(v.total / v.count).toFixed(2) : 0])
  );
}

/**
 * Rank weaknesses by impact — lower average score = higher priority.
 */
function rankWeaknesses(topicScores, maxWeaknesses = 5) {
  return Object.entries(topicScores)
    .filter(([k]) => !k.includes(':'))   // top-level only
    .sort(([, a], [, b]) => a - b)
    .slice(0, maxWeaknesses)
    .map(([topic, avgScore], i) => ({
      rank:         i + 1,
      topic,
      avgScore,
      severity:     avgScore < 4 ? 'critical' : avgScore < 6 ? 'moderate' : 'mild',
      impactLabel:  avgScore < 4 ? 'Fix first — biggest gain' :
                    avgScore < 6 ? 'Worth practising'         : 'Minor improvement area',
    }));
}

/**
 * Compute per-skill delta between two mock session arrays.
 * Returns the MINIMUM_DELTA constant for threshold checking.
 */
const MINIMUM_DELTA = 1.0;   // ±1 point = "no significant change"

function computeDeltas(mock1Topics, mock2Topics) {
  const allTopics = new Set([...Object.keys(mock1Topics), ...Object.keys(mock2Topics)]);
  const deltas = [];
  for (const topic of allTopics) {
    if (topic.includes(':')) continue;  // skip sub-dimensions at top level
    const m1 = mock1Topics[topic] ?? null;
    const m2 = mock2Topics[topic] ?? null;
    if (m1 === null || m2 === null) continue;
    const delta = +(m2 - m1).toFixed(2);
    const significant = Math.abs(delta) >= MINIMUM_DELTA;
    deltas.push({
      topic,
      mock1Score: m1,
      mock2Score: m2,
      delta,
      significant,
      verdict:   !significant ? 'no_change'   :
                 delta > 0    ? 'improved'     : 'declined',
    });
  }
  return deltas;
}

function overallVerdict(deltas) {
  const sig = deltas.filter(d => d.significant);
  if (sig.length === 0) return 'no_significant_change';
  const improved  = sig.filter(d => d.verdict === 'improved').length;
  const declined  = sig.filter(d => d.verdict === 'declined').length;
  if (improved > 0 && declined === 0) return 'improved';
  if (declined > 0 && improved === 0) return 'not_improved';
  return 'mixed';
}

// ── Performance Dashboard ──────────────────────────────────────────────────────

export const getPerformanceDashboard = async (userId, { limit = 10 } = {}) => {
  const sessions = await MockSession
    .find({ userId, status: 'completed' })
    .sort({ completedAt: -1 })
    .limit(+limit)
    .lean();

  if (sessions.length === 0) {
    return {
      totalMocks: 0,
      avgScore: 0,
      trend: [],
      topicBreakdown: {},
      communication: { avgWpm: 0, avgFillers: 0 },
      note: 'No completed mock sessions yet. Complete your first mock to see analytics.',
    };
  }

  // Trend over time (most recent last for chart)
  const trend = sessions
    .map(s => ({ date: s.completedAt, score: s.overallScore, roundType: s.roundType }))
    .reverse();

  // Aggregate topic scores across all sessions
  const allAnswers = await MockAnswer
    .find({ sessionId: { $in: sessions.map(s => s._id) } })
    .lean();

  const topicScores = aggregateTopicScores(allAnswers);

  // Communication (from speech metrics)
  const sessionsWithSpeech = sessions.filter(s => s.speechMetrics?.wpm);
  const avgWpm     = sessionsWithSpeech.length
    ? Math.round(sessionsWithSpeech.reduce((a, s) => a + (s.speechMetrics?.wpm || 0), 0) / sessionsWithSpeech.length)
    : 0;
  const avgFillers = sessionsWithSpeech.length
    ? Math.round(sessionsWithSpeech.reduce((a, s) => a + (s.speechMetrics?.fillerCount || 0), 0) / sessionsWithSpeech.length)
    : 0;

  const avgScore = sessions.length
    ? +(sessions.reduce((a, s) => a + (s.overallScore || 0), 0) / sessions.length).toFixed(2)
    : 0;

  // Per-round type breakdown
  const byRoundType = {};
  for (const s of sessions) {
    if (!byRoundType[s.roundType]) byRoundType[s.roundType] = { total: 0, count: 0 };
    byRoundType[s.roundType].total += s.overallScore || 0;
    byRoundType[s.roundType].count += 1;
  }
  const roundTypeAvg = Object.fromEntries(
    Object.entries(byRoundType).map(([rt, v]) => [rt, +(v.total / v.count).toFixed(2)])
  );

  return {
    totalMocks:   sessions.length,
    avgScore,
    trend,
    topicBreakdown: topicScores,
    roundTypeAvg,
    communication: { avgWpm, avgFillers },
    recentSessions: sessions.slice(0, 5).map(s => ({
      _id: s._id, roundType: s.roundType, overallScore: s.overallScore,
      completedAt: s.completedAt, difficulty: s.difficulty,
    })),
  };
};

// ── Weakness Ranking ──────────────────────────────────────────────────────────

export const getRankedWeaknesses = async (userId, { sessionId, limit = 5 } = {}) => {
  let sessions;
  if (sessionId) {
    const s = await MockSession.findOne({ _id: sessionId, userId }).lean();
    if (!s) throw ApiError.notFound('Session not found');
    sessions = [s];
  } else {
    sessions = await MockSession
      .find({ userId, status: 'completed' })
      .sort({ completedAt: -1 })
      .limit(5)
      .lean();
  }

  if (sessions.length === 0) {
    return {
      weaknesses: [],
      note: 'No sessions to analyse. Complete a mock interview first.',
    };
  }

  const allAnswers = await MockAnswer
    .find({ sessionId: { $in: sessions.map(s => s._id) } })
    .lean();

  const topicScores = aggregateTopicScores(allAnswers);
  const weaknesses  = rankWeaknesses(topicScores, +limit);

  return {
    weaknesses,
    topicScores,
    analysedSessions: sessions.length,
    top3: weaknesses.slice(0, 3).map(w => w.topic),
  };
};

// ── Mock Comparison ───────────────────────────────────────────────────────────

export const getMockComparison = async (userId, { mock1Id, mock2Id } = {}) => {
  // If IDs provided, compare those two; otherwise compare last two sessions
  let sessions;
  if (mock1Id && mock2Id) {
    sessions = await MockSession
      .find({ _id: { $in: [mock1Id, mock2Id] }, userId, status: 'completed' })
      .sort({ completedAt: 1 })
      .lean();
  } else {
    sessions = await MockSession
      .find({ userId, status: 'completed' })
      .sort({ completedAt: -1 })
      .limit(2)
      .lean()
      .then(arr => arr.reverse());
  }

  if (sessions.length < 2) {
    return {
      available: false,
      note: 'Need at least 2 completed mock sessions to compare. Complete another mock first.',
      mock1: null,
      mock2: null,
      deltas: [],
      verdict: null,
    };
  }

  const [s1, s2] = sessions;

  const [a1, a2] = await Promise.all([
    MockAnswer.find({ sessionId: s1._id }).lean(),
    MockAnswer.find({ sessionId: s2._id }).lean(),
  ]);

  const topics1 = aggregateTopicScores(a1);
  const topics2 = aggregateTopicScores(a2);
  const deltas  = computeDeltas(topics1, topics2);
  const verdict = overallVerdict(deltas);

  // Plain-language explanation
  const improved  = deltas.filter(d => d.verdict === 'improved').map(d => d.topic);
  const declined  = deltas.filter(d => d.verdict === 'declined').map(d => d.topic);
  const unchanged = deltas.filter(d => d.verdict === 'no_change').map(d => d.topic);

  let explanation = '';
  if (improved.length > 0) explanation += `Your ${improved.join(', ')} answers improved. `;
  if (declined.length > 0) explanation += `Your ${declined.join(', ')} answers declined. `;
  if (unchanged.length > 0) explanation += `${unchanged.join(', ')} remained similar (within ±1 point). `;
  if (!explanation) explanation = 'No significant changes detected between the two sessions.';

  const overallDelta = +((s2.overallScore || 0) - (s1.overallScore || 0)).toFixed(2);

  return {
    available:    true,
    mock1:        { _id: s1._id, overallScore: s1.overallScore, roundType: s1.roundType, completedAt: s1.completedAt },
    mock2:        { _id: s2._id, overallScore: s2.overallScore, roundType: s2.roundType, completedAt: s2.completedAt },
    overallDelta,
    deltas,
    verdict,
    explanation:  explanation.trim(),
    minimumDelta: MINIMUM_DELTA,
    statisticalNote: `A change of ±${MINIMUM_DELTA} points or less is not considered significant.`,
  };
};

// ── Improvement Loop ──────────────────────────────────────────────────────────

const MAX_LOOP_ITERATIONS = 3;

export const processImprovementLoop = async (userId, { comparisonData, loopIteration = 1 }) => {
  if (!comparisonData) throw ApiError.badRequest('comparisonData is required');

  const { verdict, deltas, mock1, mock2 } = comparisonData;

  if (loopIteration > MAX_LOOP_ITERATIONS) {
    return {
      action: 'max_iterations_reached',
      message: `You've completed ${MAX_LOOP_ITERATIONS} improvement cycles. Consider moving to the next preparation stage.`,
      recommendation: 'move_on',
    };
  }

  if (verdict === 'improved') {
    const remaining = (deltas || []).filter(d => d.verdict !== 'improved');
    return {
      action:     'next_weakness',
      message:    'Great improvement! Moving to the next weakness area.',
      nextWeakness: remaining[0]?.topic || null,
      recommendation: remaining.length > 0 ? 'generate_new_roadmap' : 'readiness_check',
    };
  }

  if (verdict === 'not_improved' || verdict === 'mixed') {
    return {
      action:     'regenerate_roadmap',
      message:    verdict === 'not_improved'
        ? 'No improvement detected. Generating a new Roadmap 2 with a different approach.'
        : 'Mixed results. Regenerating Roadmap 2 focused on declined areas.',
      loopIteration: loopIteration + 1,
      strategy:   loopIteration === 1 ? 'different_resources' :
                  loopIteration === 2 ? 'spaced_repetition'   : 'expert_mentoring',
      recommendation: 'regenerate_roadmap',
      declinedTopics: (deltas || []).filter(d => d.verdict === 'declined').map(d => d.topic),
    };
  }

  return {
    action: 'no_significant_change',
    message: 'No significant difference detected. Try a different practice strategy.',
    recommendation: 'regenerate_roadmap',
    loopIteration: loopIteration + 1,
  };
};

