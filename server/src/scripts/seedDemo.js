/**
 * Demo Data Seeder — Phase 20
 * Seeds a complete end-to-end demo student journey (demo@careerforge.ai / Demo1234!)
 * with company DNA (TCS), JD, resume, gap report, two roadmaps, two mock sessions
 * showing measurable improvement, readiness report, AI coach thread, and job tracker apps.
 *
 * Run:
 *   cd server && npm run seed:demo
 * Or export { seedDemo } for programmatic tests.
 */
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { connectDB }     from '../config/db.js';
import logger            from '../utils/logger.js';
import User              from '../models/User.js';
import Profile           from '../models/Profile.js';
import Company           from '../models/Company.js';
import CompanyRound      from '../models/CompanyRound.js';
import JobDescription    from '../models/JobDescription.js';
import Resume            from '../models/Resume.js';
import Journey           from '../models/Journey.js';
import GapReport         from '../models/GapReport.js';
import Roadmap           from '../models/Roadmap.js';
import RoadmapTask       from '../models/RoadmapTask.js';
import MockSession       from '../models/MockSession.js';
import MockAnswer        from '../models/MockAnswer.js';
import Evaluation        from '../models/Evaluation.js';
import Metric            from '../models/Metric.js';
import ReadinessReport   from '../models/ReadinessReport.js';
import CoachThread       from '../models/CoachThread.js';
import Application       from '../models/Application.js';
import Notification      from '../models/Notification.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_DIR = path.resolve(__dirname, '../../../data/demo-fixtures');

const readFixture = (filename) =>
  JSON.parse(readFileSync(path.join(FIXTURE_DIR, filename), 'utf-8'));

export async function seedDemo({ disconnectWhenDone = false } = {}) {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  const studentData   = readFixture('demo-student.json');
  const companyData   = readFixture('demo-company.json');
  const resumeData    = readFixture('demo-resume.json');
  const gapData       = readFixture('demo-gap-report.json');
  const roadmapData   = readFixture('demo-roadmap.json');
  const mockData      = readFixture('demo-mock-session.json');
  const evalData      = readFixture('demo-mock-evaluation.json');
  const readinessData = readFixture('demo-readiness-report.json');
  const coachData     = readFixture('demo-coach-thread.json');

  // 1. Demo User (demo@careerforge.ai / Demo1234!)
  const passwordHash = await bcrypt.hash('Demo1234!', 10);
  const user = await User.findOneAndUpdate(
    { email: studentData.user.email },
    {
      $set: {
        ...studentData.user,
        passwordHash,
        'consent.consentDate': new Date(),
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  // Clean previous demo journey artifacts linked to demo user so seeding is idempotent
  const existingRoadmaps = await Roadmap.find({ userId: user._id }).select('_id').lean();
  const existingMocks    = await MockSession.find({ userId: user._id }).select('_id').lean();
  await Promise.all([
    RoadmapTask.deleteMany({ roadmapId: { $in: existingRoadmaps.map(r => r._id) } }),
    MockAnswer.deleteMany({ sessionId: { $in: existingMocks.map(m => m._id) } }),
    Metric.deleteMany({ userId: user._id }),
    Evaluation.deleteMany({ userId: user._id }),
    MockSession.deleteMany({ userId: user._id }),
    Roadmap.deleteMany({ userId: user._id }),
    GapReport.deleteMany({ userId: user._id }),
    ReadinessReport.deleteMany({ userId: user._id }),
    JobDescription.deleteMany({ userId: user._id }),
    Resume.deleteMany({ userId: user._id }),
    Journey.deleteMany({ userId: user._id }),
    CoachThread.deleteMany({ userId: user._id }),
    Application.deleteMany({ userId: user._id }),
    Notification.deleteMany({ userId: user._id }),
  ]);

  // 2. Demo Profile
  await Profile.findOneAndUpdate(
    { userId: user._id },
    { $set: { ...studentData.profile, userId: user._id } },
    { upsert: true, new: true, runValidators: true }
  );

  // 3. Company + Rounds (TCS)
  const company = await Company.findOneAndUpdate(
    { slug: companyData.company.slug },
    { $set: { ...companyData.company, lastVerified: new Date() } },
    { upsert: true, new: true, runValidators: true }
  );

  await CompanyRound.deleteMany({ companyId: company._id });
  const rounds = [];
  for (const r of companyData.rounds) {
    const createdRound = await CompanyRound.create({
      ...r,
      companyId: company._id,
      lastVerified: new Date(),
    });
    rounds.push(createdRound);
  }

  // 4. Job Description
  const jd = await JobDescription.create({
    ...companyData.jobDescription,
    userId: user._id,
    companyId: company._id,
  });

  // 5. Resume
  await Resume.create({
    ...resumeData.resume,
    userId: user._id,
    atsAnalysis: {
      ...resumeData.resume.atsAnalysis,
      analyzedAt: new Date(),
    },
  });

  // 6. Active Journey
  const now = Date.now();
  const journey = await Journey.create({
    userId: user._id,
    companyId: company._id,
    jobDescriptionId: jd._id,
    role: companyData.jobDescription.role,
    state: 'FINAL_PREP',
    readinessScore: readinessData.readinessReport.overallScore,
    isActive: true,
    stateHistory: [
      { state: 'ACCOUNT_CREATED', enteredAt: new Date(now - 21 * 86400000), exitedAt: new Date(now - 20 * 86400000) },
      { state: 'RESUME_STAGE',    enteredAt: new Date(now - 20 * 86400000), exitedAt: new Date(now - 19 * 86400000) },
      { state: 'GAP_ANALYZED',    enteredAt: new Date(now - 18 * 86400000), exitedAt: new Date(now - 17 * 86400000) },
      { state: 'ROADMAP1_ACTIVE', enteredAt: new Date(now - 17 * 86400000), exitedAt: new Date(now - 14 * 86400000) },
      { state: 'MOCK1_DONE',      enteredAt: new Date(now - 14 * 86400000), exitedAt: new Date(now - 12 * 86400000) },
      { state: 'ROADMAP2_ACTIVE', enteredAt: new Date(now - 12 * 86400000), exitedAt: new Date(now - 2 * 86400000) },
      { state: 'MOCK2_DONE',      enteredAt: new Date(now - 2 * 86400000),  exitedAt: new Date(now - 1 * 86400000) },
      { state: 'FINAL_PREP',      enteredAt: new Date(now - 1 * 86400000),  exitedAt: null },
    ],
  });

  // 7. Gap Report
  const roundMap = Object.fromEntries(rounds.map(r => [r.roundType, r._id]));
  await GapReport.create({
    ...gapData.gapReport,
    userId: user._id,
    journeyId: journey._id,
    roundWiseGaps: gapData.gapReport.roundWiseGaps.map(rg => ({
      ...rg,
      roundId: roundMap[rg.roundType] || rounds[0]?._id,
    })),
  });

  // 8. Mock Sessions, Answers, Metrics & Evaluations (Mock 1 + Mock 2)
  const sessionDocsByLabel = {};
  for (const s of mockData.sessions) {
    const completedAt = new Date(now - (s.daysAgo || 1) * 86400000);
    const startedAt   = new Date(completedAt.getTime() - (s.duration || 30) * 60000);
    const sessionDoc  = await MockSession.create({
      userId: user._id,
      journeyId: journey._id,
      companyId: company._id,
      roundType: s.roundType,
      difficulty: s.difficulty,
      duration: s.duration,
      questionCount: s.questionCount,
      status: s.status,
      isFirstMock: s.isFirstMock,
      startedAt,
      completedAt,
      overallScore: s.overallScore,
      overallFeedback: s.overallFeedback,
      metrics: s.metrics,
      speechMetrics: s.speechMetrics,
      cameraMetrics: s.cameraMetrics,
    });
    sessionDocsByLabel[s.label] = sessionDoc;

    for (const ans of s.answers) {
      await MockAnswer.create({ ...ans, sessionId: sessionDoc._id });
    }
    await Metric.create({ sessionId: sessionDoc._id, userId: user._id, type: 'speech', data: s.speechMetrics });
    await Metric.create({ sessionId: sessionDoc._id, userId: user._id, type: 'camera', data: s.cameraMetrics });
  }

  for (const ev of evalData.evaluations) {
    const targetSession = sessionDocsByLabel[ev.sessionLabel];
    const prevSession   = ev.sessionLabel === 'mock2_remedial' ? sessionDocsByLabel.mock1_baseline : null;
    await Evaluation.create({
      sessionId: targetSession._id,
      userId: user._id,
      scores: ev.scores,
      strengths: ev.strengths,
      weaknesses: ev.weaknesses,
      priorityWeakness: ev.priorityWeakness,
      comparison: {
        previousSessionId: prevSession?._id || null,
        deltas: ev.comparison.deltas,
        verdict: ev.comparison.verdict,
      },
      recommendations: ev.recommendations,
    });
  }

  // 9. Roadmaps & Tasks (Roadmap 1 + Closed-Loop Roadmap 2)
  for (const key of ['roadmap1', 'roadmap2']) {
    const { tasks, ...rmFields } = roadmapData[key];
    const rmDoc = await Roadmap.create({
      ...rmFields,
      userId: user._id,
      journeyId: journey._id,
      sourceSessionId: key === 'roadmap2' ? sessionDocsByLabel.mock1_baseline?._id : null,
    });
    for (const t of tasks) {
      await RoadmapTask.create({
        ...t,
        roadmapId: rmDoc._id,
        completedAt: t.status === 'completed' ? new Date(now - 3 * 86400000) : null,
      });
    }
  }

  // 10. Readiness Report + Job Tracker Applications + Coach Thread + Notification
  await ReadinessReport.create({
    ...readinessData.readinessReport,
    userId: user._id,
    journeyId: journey._id,
    companyId: company._id,
  });

  for (const appItem of readinessData.applications) {
    await Application.create({
      ...appItem,
      userId: user._id,
      companyId: company._id,
      jdId: jd._id,
      appliedDate: appItem.status !== 'wishlist' ? new Date(now - 5 * 86400000) : null,
    });
  }

  await CoachThread.create({
    userId: user._id,
    topic: coachData.topic,
    messages: coachData.messages,
  });

  await Notification.create({
    userId: user._id,
    type: 'success',
    title: 'Readiness Threshold Reached (79/100)',
    message: 'Your Mock 2 score jumped +2.0 pts after Roadmap 2. You are READY for TCS Digital interviews.',
    link: '/app/readiness',
    isRead: false,
  });

  logger.info(
    { email: user.email, company: company.name, readiness: readinessData.readinessReport.overallScore },
    '✅ Demo student and full closed-loop journey seeded successfully'
  );

  if (disconnectWhenDone) {
    await mongoose.disconnect();
  }

  return { user, company, journey };
}

// Run only when invoked directly (`node src/scripts/seedDemo.js`)
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  seedDemo({ disconnectWhenDone: true }).catch((err) => {
    logger.error(err, 'Demo seed failed');
    process.exit(1);
  });
}

