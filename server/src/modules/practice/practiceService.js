/**
 * Practice Service — Phase 12
 * Handles aptitude/technical quizzes, quiz sessions, mastery tracking, and analytics.
 */
import Question   from '../../models/Question.js';
import Attempt    from '../../models/Attempt.js';
import Profile    from '../../models/Profile.js';
import { ApiError } from '../../utils/ApiError.js';
import logger     from '../../utils/logger.js';

const AI_SERVICE = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// ─── In-memory quiz sessions (replace with Redis in production) ───────────────
const activeSessions = new Map();

// ─── Questions ───────────────────────────────────────────────────────────────

/**
 * Get questions filtered by type, topic, difficulty, and count.
 */
export const getQuestions = async ({ type, topic, difficulty, count = 10, excludeIds = [] }) => {
  const filter = {};
  if (type)       filter.type = type;
  if (topic)      filter.topic = { $regex: new RegExp(topic, 'i') };
  if (difficulty) filter.difficulty = Number(difficulty);
  if (excludeIds?.length) filter._id = { $nin: excludeIds };

  const questions = await Question
    .find(filter)
    .select('-correctAnswer')  // Hide answers
    .limit(Math.min(50, count))
    .lean();

  return questions;
};

// ─── Quiz Session ─────────────────────────────────────────────────────────────

/**
 * Start a timed quiz session.
 */
export const startQuiz = async (userId, { type, topic, difficulty, count = 10, timeLimitMinutes = 15 }) => {
  const questions = await getQuestions({ type, topic, difficulty, count });

  if (questions.length === 0) {
    throw ApiError.notFound('No questions found for the selected filters. Try different topic or difficulty.');
  }

  const sessionId = `${userId}-${Date.now()}`;
  const session = {
    sessionId,
    userId,
    type,
    topic,
    questions:    questions.map(q => ({ ...q, _id: q._id.toString() })),
    answers:      {},
    startedAt:    new Date(),
    timeLimitMs:  timeLimitMinutes * 60 * 1000,
    submitted:    false,
  };
  activeSessions.set(sessionId, session);

  // Return questions without correct answers
  return {
    sessionId,
    questions: questions.map(q => ({
      _id:        q._id.toString(),
      question:   q.question,
      options:    q.options,
      type:       q.type,
      topic:      q.topic,
      difficulty: q.difficulty,
      timeLimitMinutes,
    })),
    timeLimitMinutes,
    startedAt: session.startedAt,
  };
};

/**
 * Submit a single answer during a quiz.
 */
export const submitAnswer = async (userId, { sessionId, questionId, answer }) => {
  const session = activeSessions.get(sessionId);
  if (!session || session.userId !== userId) throw ApiError.notFound('Session not found or expired');
  if (session.submitted) throw ApiError.badRequest('Quiz already submitted');

  const elapsed = Date.now() - session.startedAt.getTime();
  if (elapsed > session.timeLimitMs) {
    return await submitQuiz(userId, { sessionId });
  }

  session.answers[questionId] = { answer, answeredAt: new Date() };
  return { saved: true };
};

/**
 * Submit entire quiz, compute score, persist attempts.
 */
export const submitQuiz = async (userId, { sessionId }) => {
  const session = activeSessions.get(sessionId);
  if (!session || session.userId !== userId) throw ApiError.notFound('Session not found or expired');

  if (session.submitted) {
    return activeSessions.get(`${sessionId}-result`);
  }
  session.submitted = true;

  // Fetch correct answers
  const qIds    = session.questions.map(q => q._id);
  const correct = await Question.find({ _id: { $in: qIds } }).select('+correctAnswer').lean();
  const correctMap = {};
  for (const q of correct) correctMap[q._id.toString()] = q;

  let score = 0;
  const results = [];

  for (const q of session.questions) {
    const userAnswer = session.answers[q._id]?.answer || '';
    const correctQ   = correctMap[q._id];
    const isCorrect  = correctQ && userAnswer.trim().toLowerCase() === correctQ.correctAnswer?.trim().toLowerCase();

    if (isCorrect) score++;

    results.push({
      questionId:    q._id,
      question:      q.question,
      options:       q.options,
      userAnswer,
      correctAnswer: correctQ?.correctAnswer || '',
      isCorrect:     isCorrect || false,
      explanation:   correctQ?.explanation || '',
      topic:         q.topic,
      difficulty:    q.difficulty,
    });

    // Persist attempt
    try {
      await Attempt.create({
        userId,
        questionId: q._id,
        type:       session.type,
        answer:     userAnswer,
        isCorrect:  isCorrect || false,
        score:      isCorrect ? 1 : 0,
        timeTaken:  session.answers[q._id]
          ? Math.round((session.answers[q._id].answeredAt - session.startedAt) / 1000)
          : 0,
      });

      // Update question stats
      await Question.findByIdAndUpdate(q._id, {
        $inc: { timesAttempted: 1 },
      });
    } catch (err) {
      logger.warn({ err: err.message }, 'Failed to persist attempt');
    }
  }

  const result = {
    sessionId,
    score,
    total:    session.questions.length,
    percent:  Math.round(score / session.questions.length * 100),
    results,
    timeTaken: Math.round((Date.now() - session.startedAt.getTime()) / 1000),
    type:     session.type,
    topic:    session.topic,
  };

  activeSessions.set(`${sessionId}-result`, result);
  activeSessions.delete(sessionId);

  // Update mastery
  await updateMastery(userId, session.type, session.topic, result.percent);

  return result;
};

// ─── Topic Mastery ───────────────────────────────────────────────────────────

const MASTERY_LEVELS = ['novice', 'learning', 'proficient', 'master'];

function masteryLevel(accuracy) {
  if (accuracy >= 90) return 'master';
  if (accuracy >= 70) return 'proficient';
  if (accuracy >= 50) return 'learning';
  return 'novice';
}

async function updateMastery(userId, type, topic, accuracy) {
  if (!topic) return;
  try {
    await Profile.findOneAndUpdate(
      { userId },
      {
        $set: {
          [`topicMastery.${type}.${topic.replace(/\s/g, '_')}`]: {
            accuracy,
            level: masteryLevel(accuracy),
            lastAttempt: new Date(),
          },
        },
      },
      { upsert: false }
    );
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to update mastery');
  }
}

export const getMastery = async (userId) => {
  const profile = await Profile.findOne({ userId }).select('topicMastery').lean();
  return profile?.topicMastery || {};
};

// ─── Attempt Analytics ────────────────────────────────────────────────────────

export const getStats = async (userId) => {
  const attempts = await Attempt.find({ userId }).sort({ createdAt: -1 }).limit(500).lean();

  // Per-topic accuracy
  const byTopic = {};
  for (const a of attempts) {
    const q = await Question.findById(a.questionId).select('topic').lean();
    const topic = q?.topic || 'Unknown';
    if (!byTopic[topic]) byTopic[topic] = { correct: 0, total: 0 };
    byTopic[topic].total++;
    if (a.isCorrect) byTopic[topic].correct++;
  }

  const topicStats = Object.entries(byTopic).map(([topic, data]) => ({
    topic,
    total:    data.total,
    correct:  data.correct,
    accuracy: data.total > 0 ? Math.round(data.correct / data.total * 100) : 0,
    mastery:  masteryLevel(data.total > 0 ? Math.round(data.correct / data.total * 100) : 0),
  })).sort((a, b) => b.total - a.total);

  const total     = attempts.length;
  const correct   = attempts.filter(a => a.isCorrect).length;
  const overall   = total > 0 ? Math.round(correct / total * 100) : 0;

  // Weak topics (accuracy < 60%)
  const weakTopics = topicStats.filter(t => t.accuracy < 60 && t.total >= 3).map(t => t.topic);

  return { total, correct, overall, topicStats, weakTopics };
};

// ─── AI Code Review ───────────────────────────────────────────────────────────

export const reviewCode = async (userId, { code, language, problemDescription, testResults }) => {
  try {
    const res = await fetch(`${AI_SERVICE}/practice/code-review`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language, problemDescription, testResults }),
    });
    if (!res.ok) throw new Error('AI service error');
    const json = await res.json();
    return json.data;
  } catch {
    // Fallback review
    return {
      correctness:  'Unable to fully analyze — AI service unavailable',
      efficiency:   'Review your time complexity manually',
      style:        'Ensure variable names are meaningful and code is clean',
      suggestions:  ['Add comments to explain your logic', 'Consider edge cases: empty input, null values', 'Review time and space complexity'],
      improvedCode: null,
    };
  }
};

// ─── Flashcards (SM-2 simplified) ────────────────────────────────────────────

// Flashcard data embedded in questions for now (questions with type='technical' can serve as flashcards)
export const getFlashcards = async (userId, { topic, count = 10 }) => {
  const filter = { type: 'technical' };
  if (topic) filter.topic = { $regex: new RegExp(topic, 'i') };

  const cards = await Question.find(filter)
    .select('-correctAnswer')
    .limit(count)
    .lean();

  return cards.map(c => ({
    id:       c._id,
    front:    c.question,
    back:     c.explanation || 'Review the concept and check your notes.',
    topic:    c.topic,
    difficulty: c.difficulty,
  }));
};
