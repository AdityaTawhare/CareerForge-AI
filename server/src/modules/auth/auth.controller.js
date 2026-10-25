import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { env } from '../../config/env.js';
import * as authService from './auth.service.js';
import { accessCookieOptions, refreshCookieOptions } from './auth.utils.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const setAuthCookies = (res, { accessToken, refreshToken }) => {
  const isProd = env.isProduction;
  res.cookie('accessToken',  accessToken,  accessCookieOptions(isProd));
  res.cookie('refreshToken', refreshToken, refreshCookieOptions(isProd));
};

const clearAuthCookies = (res) => {
  res.clearCookie('accessToken',  { path: '/' });
  res.clearCookie('refreshToken', { path: '/api/auth' });
};

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Create a new account
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password]
 *             properties:
 *               firstName: { type: string }
 *               lastName:  { type: string }
 *               email:     { type: string, format: email }
 *               password:  { type: string, minLength: 8 }
 *     responses:
 *       201:
 *         description: Account created, cookies set
 *       409:
 *         description: Email already registered
 */
export const signup = asyncHandler(async (req, res) => {
  const result = await authService.signup(req.body);
  setAuthCookies(res, result);
  res.status(201).json(ApiResponse.success({ user: result.user }, 'Account created successfully'));
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login and receive auth cookies
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Logged in, cookies set
 *       401:
 *         description: Invalid credentials
 */
export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  setAuthCookies(res, result);
  res.json(ApiResponse.success({ user: result.user }, 'Login successful'));
});

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout and clear auth cookies
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Logged out
 */
export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  res.json(ApiResponse.success(null, 'Logged out successfully'));
});

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token using refresh cookie
 *     tags: [Auth]
 *     security: []
 *     responses:
 *       200:
 *         description: New access token issued
 *       401:
 *         description: Invalid or expired refresh token
 */
export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  const result = await authService.refreshTokens(refreshToken);
  setAuthCookies(res, result);
  res.json(ApiResponse.success({ user: result.user }, 'Tokens refreshed'));
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Current user object
 *       401:
 *         description: Not authenticated
 */
export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  res.json(ApiResponse.success({ user }));
});

/**
 * @swagger
 * /api/users/onboarding:
 *   post:
 *     summary: Submit onboarding wizard data
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Onboarding saved
 */
export const onboarding = asyncHandler(async (req, res) => {
  await authService.saveOnboarding(req.user.id, req.body);
  res.json(ApiResponse.success(null, 'Onboarding complete'));
});

/**
 * @swagger
 * /api/users/profile:
 *   put:
 *     summary: Update user profile
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Updated user
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.id, req.body);
  res.json(ApiResponse.success({ user }, 'Profile updated'));
});

/**
 * @swagger
 * /api/users/change-password:
 *   put:
 *     summary: Change password
 *     tags: [Users]
 */
export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.body);
  clearAuthCookies(res); // Force re-login after password change
  res.json(ApiResponse.success(null, 'Password changed. Please log in again.'));
});

/**
 * @swagger
 * /api/users/me:
 *   delete:
 *     summary: Delete account and all data
 *     tags: [Users]
 */
export const deleteAccount = asyncHandler(async (req, res) => {
  await authService.deleteAccount(req.user.id);
  clearAuthCookies(res);
  res.json(ApiResponse.success(null, 'Account deleted'));
});

/**
 * @swagger
 * /api/admin/users/{id}/role:
 *   put:
 *     summary: Change a user's role (admin only)
 *     tags: [Admin]
 */
export const changeUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const user = await authService.changeUserRole(req.params.id, role);
  res.json(ApiResponse.success({ user }, 'Role updated'));
});
