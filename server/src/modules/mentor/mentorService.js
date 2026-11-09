/**
 * Mentor Service — Phase 17
 * Mentor sees only their assigned students (User.mentorId === mentor's userId)
 * We store mentorId on the Profile model — adding a virtual link here via Profile query.
 */
import User           from '../../models/User.js';
import Profile        from '../../models/Profile.js';
import Journey        from '../../models/Journey.js';
import GapReport      from '../../models/GapReport.js';
import MockSession    from '../../models/MockSession.js';
import ReadinessReport from '../../models/ReadinessReport.js';

/** Get all students assigned to this mentor */
export async function getStudents(mentorId) {
  // Find profiles where mentorId matches
  const profiles = await Profile.find({ mentorId }).lean();
  if (!profiles.length) return [];

  const userIds = profiles.map(p => p.userId);
  const users   = await User.find({ _id: { $in: userIds } }).lean();
  const journeys = await Journey.find({ userId: { $in: userIds } }).lean();
  const readiness = await ReadinessReport.find({ userId: { $in: userIds } }).sort({ createdAt: -1 }).lean();

  // Last activity: latest mock session per user
  const mocks = await MockSession.find({ userId: { $in: userIds } }).sort({ createdAt: -1 }).lean();
  const lastMockMap = {};
  for (const m of mocks) {
    if (!lastMockMap[m.userId.toString()]) lastMockMap[m.userId.toString()] = m.createdAt;
  }

  return users.map(u => {
    const uid = u._id.toString();
    const journey  = journeys.find(j => j.userId.toString() === uid);
    const rScore   = readiness.find(r => r.userId?.toString() === uid);
    const profile  = profiles.find(p => p.userId?.toString() === uid);
    const lastActivity = lastMockMap[uid] || u.updatedAt;
    const daysSinceActivity = Math.floor((Date.now() - new Date(lastActivity)) / (1000 * 60 * 60 * 24));

    return {
      _id:              u._id,
      name:             `${u.firstName} ${u.lastName}`,
      email:            u.email,
      targetCompany:    profile?.targetCompany || journey?.targetCompany || 'N/A',
      journeyState:     journey?.state || 'N/A',
      readinessScore:   rScore?.overallScore ?? null,
      readinessDecision: rScore?.decision ?? null,
      lastActivity,
      riskFlags: [
        ...(daysSinceActivity >= 7 ? ['No activity in 7+ days'] : []),
        ...((rScore?.overallScore ?? 100) < 40 ? ['Readiness score below 40'] : []),
      ],
      mentorNotes: profile?.mentorNotes || [],
    };
  });
}

/** Get a specific student's full journey details */
export async function getStudentJourney(mentorId, studentId) {
  // Verify student is assigned to this mentor
  const profile = await Profile.findOne({ userId: studentId, mentorId }).lean();
  if (!profile) throw Object.assign(new Error('Student not found or not assigned to you'), { statusCode: 403 });

  const user       = await User.findById(studentId).lean();
  const journey    = await Journey.findOne({ userId: studentId }).lean();
  const gap        = await GapReport.findOne({ userId: studentId }).sort({ createdAt: -1 }).lean();
  const readiness  = await ReadinessReport.findOne({ userId: studentId }).sort({ createdAt: -1 }).lean();
  const mocks      = await MockSession.find({ userId: studentId }).sort({ createdAt: -1 }).limit(5).lean();

  return {
    student:   { _id: user._id, name: `${user.firstName} ${user.lastName}`, email: user.email },
    journey,
    gap,
    readiness,
    recentMocks: mocks,
    mentorNotes: profile.mentorNotes || [],
  };
}

/** Add mentor feedback / note to student profile */
export async function addFeedback(mentorId, studentId, { note }) {
  const profile = await Profile.findOne({ userId: studentId, mentorId });
  if (!profile) throw Object.assign(new Error('Student not found or not assigned to you'), { statusCode: 403 });

  if (!profile.mentorNotes) profile.mentorNotes = [];
  profile.mentorNotes.push({ note, addedAt: new Date(), mentorId });
  await profile.save();
  return profile.mentorNotes;
}

