/**
 * Privacy Service — Phase 18
 * GDPR-style: export all user data, delete account with cascade
 */
import User           from '../../models/User.js';
import Profile        from '../../models/Profile.js';
import Resume         from '../../models/Resume.js';
import Journey        from '../../models/Journey.js';
import GapReport      from '../../models/GapReport.js';
import Roadmap        from '../../models/Roadmap.js';
import MockSession    from '../../models/MockSession.js';
import MockAnswer     from '../../models/MockAnswer.js';
import ReadinessReport from '../../models/ReadinessReport.js';
import Application    from '../../models/Application.js';
import Notification   from '../../models/Notification.js';
import CoachThread    from '../../models/CoachThread.js';
import AuditLog       from '../../models/AuditLog.js';

/** Export all user data as a JSON bundle */
export async function exportUserData(userId) {
  const [
    user, profile, resumes, journeys, gaps, roadmaps,
    sessions, answers, readiness, applications, notifications,
    coachThread, auditLogs,
  ] = await Promise.all([
    User.findById(userId).lean(),
    Profile.findOne({ userId }).lean(),
    Resume.find({ userId }).lean(),
    Journey.find({ userId }).lean(),
    GapReport.find({ userId }).lean(),
    Roadmap.find({ userId }).lean(),
    MockSession.find({ userId }).lean(),
    MockAnswer.find({ sessionId: { $in: (await MockSession.find({ userId }).distinct('_id')) } }).lean(),
    ReadinessReport.find({ userId }).lean(),
    Application.find({ userId }).lean(),
    Notification.find({ userId }).lean(),
    CoachThread.findOne({ userId }).lean(),
    AuditLog.find({ userId }).lean(),
  ]);

  return {
    exportedAt:   new Date().toISOString(),
    exportVersion: '1.0',
    user: { email: user?.email, firstName: user?.firstName, lastName: user?.lastName, role: user?.role, createdAt: user?.createdAt },
    profile,
    resumes: resumes.map(r => ({ filename: r.filename, parsedData: r.parsedData, createdAt: r.createdAt })),
    journeys,
    gapReports: gaps,
    roadmaps,
    mockSessions: sessions,
    mockAnswers:  answers,
    readinessReports: readiness,
    applications,
    notifications: notifications.map(n => ({ title: n.title, message: n.message, type: n.type, isRead: n.isRead, createdAt: n.createdAt })),
    coachHistory: coachThread?.messages ?? [],
    auditLog: auditLogs.map(a => ({ action: a.action, details: a.details, createdAt: a.createdAt })),
  };
}

/** Delete all user data — cascade across all collections */
export async function deleteUserData(userId) {
  const sessionIds = await MockSession.find({ userId }).distinct('_id');

  await Promise.all([
    User.findByIdAndDelete(userId),
    Profile.findOneAndDelete({ userId }),
    Resume.deleteMany({ userId }),
    Journey.deleteMany({ userId }),
    GapReport.deleteMany({ userId }),
    Roadmap.deleteMany({ userId }),
    MockSession.deleteMany({ userId }),
    MockAnswer.deleteMany({ sessionId: { $in: sessionIds } }),
    ReadinessReport.deleteMany({ userId }),
    Application.deleteMany({ userId }),
    Notification.deleteMany({ userId }),
    CoachThread.deleteOne({ userId }),
    AuditLog.deleteMany({ userId }),
  ]);
}

/** Get consent log for user */
export async function getConsentLog(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new Error('User not found');
  return {
    termsAccepted:    user.consent?.termsAccepted ?? false,
    privacyAccepted:  user.consent?.privacyAccepted ?? false,
    aiProcessing:     user.consent?.aiProcessing ?? false,
    consentDate:      user.consent?.consentDate ?? null,
    piiMaskingActive: true, // always on
  };
}

