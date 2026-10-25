import User    from '../../models/User.js';
import Profile from '../../models/Profile.js';
import Journey from '../../models/Journey.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  hashPassword,
  comparePassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from './auth.utils.js';

// ─── Internal helpers (defined first so all exports can use them) ─────────────

const _issueTokens = (user) => {
  const payload = { id: user._id.toString(), role: user.role };
  return {
    accessToken:  signAccessToken(payload),
    refreshToken: signRefreshToken({ id: payload.id }),
    user,
  };
};

/**
 * Sign up a new user.
 * Creates User, Profile, and Journey documents in a single operation.
 */
export const signup = async ({ firstName, lastName, email, password }) => {
  // Check duplicate email
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await hashPassword(password);

  const user = await User.create({ firstName, lastName, email, passwordHash });

  // Create an empty Profile linked to the user
  await Profile.create({ userId: user._id });

  // Initialise their Journey state machine
  await Journey.create({ userId: user._id, isActive: true });

  return _issueTokens(user);
};

/**
 * Log in an existing user.
 */
export const login = async ({ email, password }) => {
  // Must explicitly select passwordHash (excluded by default)
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) throw ApiError.unauthorized('Invalid email or password');

  // Update lastLogin
  user.lastLogin = new Date();
  await user.save();

  return _issueTokens(user);
};

/**
 * Rotate tokens using a valid refresh token.
 */
export const refreshTokens = async (refreshToken) => {
  if (!refreshToken) throw ApiError.unauthorized('No refresh token provided');

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(payload.id);
  if (!user) throw ApiError.unauthorized('User not found');

  return _issueTokens(user);
};

/**
 * Get the current authenticated user (without passwordHash).
 */
export const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

/**
 * Save onboarding data to Profile and mark user as onboarded.
 */
export const saveOnboarding = async (userId, data) => {
  const {
    college, branch, year, phone,
    cgpa, backlogs,
    preferredRoles, targetCompanies, careerInterests,
    selfAssessedSkills,
    theme, language,
    termsAccepted, privacyAccepted, aiProcessing,
  } = data;

  // Update Profile
  await Profile.findOneAndUpdate(
    { userId },
    {
      college, branch, year, phone,
      academicInfo: { cgpa, backlogs },
      preferredRoles, targetCompanies, careerInterests,
      selfAssessedSkills,
    },
    { upsert: true, new: true }
  );

  // Update User preferences & consent
  const consentDate = new Date();
  await User.findByIdAndUpdate(userId, {
    isOnboarded: true,
    'preferences.theme':    theme    || 'system',
    'preferences.language': language || 'en',
    'consent.termsAccepted':   termsAccepted,
    'consent.privacyAccepted': privacyAccepted,
    'consent.aiProcessing':    aiProcessing,
    'consent.consentDate':     consentDate,
  });

  return { success: true };
};

/**
 * Update user profile fields.
 */
export const updateProfile = async (userId, { firstName, lastName, avatar, preferences }) => {
  const updates = {};
  if (firstName !== undefined) updates.firstName = firstName;
  if (lastName  !== undefined) updates.lastName  = lastName;
  if (avatar    !== undefined) updates.avatar    = avatar;
  if (preferences) {
    if (preferences.theme)        updates['preferences.theme']        = preferences.theme;
    if (preferences.language)     updates['preferences.language']     = preferences.language;
    if (preferences.reduceMotion !== undefined)
                                  updates['preferences.reduceMotion'] = preferences.reduceMotion;
  }

  const user = await User.findByIdAndUpdate(userId, updates, { new: true });
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

/**
 * Change password — requires current password verification.
 */
export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.notFound('User not found');

  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) throw ApiError.badRequest('Current password is incorrect');

  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  return { success: true };
};

/**
 * Delete the account and all associated data.
 */
export const deleteAccount = async (userId) => {
  await Promise.all([
    User.findByIdAndDelete(userId),
    Profile.findOneAndDelete({ userId }),
    Journey.deleteMany({ userId }),
  ]);
  return { success: true };
};

/**
 * Change a user's role (admin only).
 */
export const changeUserRole = async (targetUserId, newRole) => {
  const user = await User.findByIdAndUpdate(
    targetUserId,
    { role: newRole },
    { new: true }
  );
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

