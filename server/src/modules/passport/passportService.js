/**
 * Passport Service — Phase 17
 * Generate shareable public link + public view (no auth)
 */
import crypto  from 'crypto';
import Profile from '../../models/Profile.js';
import User    from '../../models/User.js';
import MockSession from '../../models/MockSession.js';

const TOKEN_TTL_DAYS = 30;

/** Generate or refresh shareable token */
export async function generateShareLink(userId) {
  const token   = crypto.randomBytes(24).toString('hex');
  const expiry  = new Date(Date.now() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  const profile = await Profile.findOneAndUpdate(
    { userId },
    { passportToken: token, passportTokenExpiry: expiry },
    { new: true, upsert: false }
  );
  if (!profile) throw new Error('Profile not found');

  return { token, expiresAt: expiry, url: `/public/passport/${token}` };
}

/** Get public passport data by token (no auth) */
export async function getPublicPassport(token) {
  const profile = await Profile.findOne({ passportToken: token }).lean();
  if (!profile) throw Object.assign(new Error('Passport not found'), { statusCode: 404 });
  if (profile.passportTokenExpiry && new Date(profile.passportTokenExpiry) < new Date()) {
    throw Object.assign(new Error('Passport link has expired'), { statusCode: 410 });
  }

  const user = await User.findById(profile.userId).lean();
  const mocks = await MockSession.find({ userId: profile.userId })
    .sort({ createdAt: -1 }).limit(5).lean();

  const mockSummary = mocks.map(m => ({
    type:         m.type,
    overallScore: m.overallScore,
    date:         m.createdAt,
  }));

  return {
    name:     user ? `${user.firstName} ${user.lastName}` : 'Student',
    college:  profile.college,
    branch:   profile.branch,
    year:     profile.year,
    headline: profile.headline,
    bio:      profile.bio,
    skills:   profile.skillsWithEvidence || [],
    projects: [], // populated from resume in future
    mockSummary,
    linkedIn: profile.linkedIn,
    github:   profile.github,
    portfolio: profile.portfolio,
    passportScore: profile.skillsWithEvidence?.length
      ? Math.round(profile.skillsWithEvidence.reduce((s, sk) => s + (sk.score || 0), 0) / profile.skillsWithEvidence.length)
      : 0,
    lastUpdated: profile.updatedAt,
  };
}

/** Revoke shareable link */
export async function revokeShareLink(userId) {
  await Profile.findOneAndUpdate({ userId }, { passportToken: null, passportTokenExpiry: null });
}

