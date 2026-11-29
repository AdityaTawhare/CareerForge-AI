/**
 * Admin Service — Phase 17
 * Cohort analytics, student listing, weak topics aggregation
 */
import User           from '../../models/User.js';
import Profile        from '../../models/Profile.js';
import ReadinessReport from '../../models/ReadinessReport.js';
import MockSession    from '../../models/MockSession.js';
import GapReport      from '../../models/GapReport.js';
import Journey        from '../../models/Journey.js';

/** Cohort analytics overview */
export async function getCohortAnalytics() {
  const totalStudents = await User.countDocuments({ role: 'student' });
  const activeStudents = await Journey.distinct('userId');

  // Average readiness from latest report per user
  const readinessReports = await ReadinessReport.aggregate([
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$userId', score: { $first: '$overallScore' }, decision: { $first: '$decision' } } },
  ]);

  const avgReadiness = readinessReports.length
    ? Math.round(readinessReports.reduce((s, r) => s + (r.score || 0), 0) / readinessReports.length)
    : 0;

  const readyCount    = readinessReports.filter(r => r.decision === 'READY').length;
  const notReadyCount = readinessReports.filter(r => r.decision === 'NOT_READY').length;

  const totalMocks = await MockSession.countDocuments();

  // Heatmap: students with their readiness scores
  const userIds = readinessReports.map(r => r._id);
  const users   = await User.find({ _id: { $in: userIds } }).lean();
  const profiles = await Profile.find({ userId: { $in: userIds } }).lean();

  const heatmap = readinessReports.map(r => {
    const user    = users.find(u => u._id.toString() === r._id.toString());
    const profile = profiles.find(p => p.userId?.toString() === r._id.toString());
    return {
      userId:  r._id,
      name:    user ? `${user.firstName} ${user.lastName}` : 'Unknown',
      score:   r.score,
      decision: r.decision,
      branch:  profile?.branch || 'N/A',
      year:    profile?.year || null,
      targetCompany: profile?.targetCompany || 'N/A',
    };
  });

  return {
    totalStudents,
    activeStudents: activeStudents.length,
    avgReadiness,
    readyCount,
    notReadyCount,
    totalMocks,
    heatmap,
  };
}

/** Student list with filters */
export async function getStudentList({ branch, year, targetCompany, minReadiness, maxReadiness } = {}) {
  const profileFilter = {};
  if (branch) profileFilter.branch = { $regex: branch, $options: 'i' };
  if (year)   profileFilter.year   = Number(year);
  if (targetCompany) profileFilter.targetCompany = { $regex: targetCompany, $options: 'i' };

  const profiles = await Profile.find(profileFilter).lean();
  const userIds  = profiles.map(p => p.userId);

  const users = await User.find({ _id: { $in: userIds }, role: 'student' }).lean();

  const readiness = await ReadinessReport.aggregate([
    { $match: { userId: { $in: userIds } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$userId', score: { $first: '$overallScore' }, decision: { $first: '$decision' } } },
  ]);
  const readinessMap = {};
  for (const r of readiness) readinessMap[r._id.toString()] = r;

  let result = users.map(u => {
    const uid     = u._id.toString();
    const profile = profiles.find(p => p.userId?.toString() === uid);
    const r       = readinessMap[uid];
    return {
      _id:          u._id,
      name:         `${u.firstName} ${u.lastName}`,
      email:        u.email,
      branch:       profile?.branch || 'N/A',
      year:         profile?.year || null,
      targetCompany: profile?.targetCompany || 'N/A',
      readinessScore: r?.score ?? null,
      decision:     r?.decision ?? null,
    };
  });

  if (minReadiness != null) result = result.filter(s => (s.readinessScore ?? 0) >= Number(minReadiness));
  if (maxReadiness != null) result = result.filter(s => (s.readinessScore ?? 100) <= Number(maxReadiness));

  return result;
}

import fs   from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT_PATH = path.resolve(__dirname, '../../../../ai-service/evals/results/combined_report.json');

/** Most common weak topics across all students */
export async function getWeakTopics() {
  const gaps = await GapReport.find().lean();
  const topicCount = {};

  for (const gap of gaps) {
    for (const sg of gap.skillGaps || []) {
      const topic = sg.skill || sg.skillName || sg.topic;
      if (topic) topicCount[topic] = (topicCount[topic] || 0) + 1;
    }
  }

  return Object.entries(topicCount)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);
}

/** Phase 19: Load reproducible evaluation evidence JSON from AI service evals */
export async function getEvaluationReport() {
  const raw = await fs.readFile(REPORT_PATH, 'utf-8');
  return JSON.parse(raw);
}

