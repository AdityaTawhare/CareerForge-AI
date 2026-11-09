import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { authenticate, authorize } from '../../middleware/auth.js';
import { validateRequest }         from '../../middleware/validateRequest.js';
import {
  signupSchema,
  loginSchema,
  changePasswordSchema,
  onboardingSchema,
} from './auth.schemas.js';
import * as ctrl from './auth.controller.js';
import * as privacyCtrl from './privacyController.js';

const router = Router();

// Strict rate limiter on auth endpoints — 10 requests per 15 min
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many auth attempts. Try again in 15 minutes.' },
  skip: (req) => req.path === '/refresh',
});

// ─── Public auth routes ───────────────────────────────────────────────────────
router.post('/signup',  authLimiter, validateRequest({ body: signupSchema }), ctrl.signup);
router.post('/login',   authLimiter, validateRequest({ body: loginSchema }),  ctrl.login);
router.post('/refresh', ctrl.refresh);

// ─── Auth routes ──────────────────────────────────────────────────────────────
router.post('/logout', ctrl.logout);
router.get( '/me',     authenticate, ctrl.getMe);

// ─── User routes ──────────────────────────────────────────────────────────────
router.post(  '/users/onboarding',      authenticate, validateRequest({ body: onboardingSchema }), ctrl.onboarding);
router.put(   '/users/profile',         authenticate, ctrl.updateProfile);
router.put(   '/users/change-password', authenticate, validateRequest({ body: changePasswordSchema }), ctrl.changePassword);
router.delete('/users/me',              authenticate, ctrl.deleteAccount);

// ─── Admin routes ─────────────────────────────────────────────────────────────
router.put('/admin/users/:id/role', authenticate, authorize('admin'), ctrl.changeUserRole);

// ─── Privacy Center routes (Phase 18) ─────────────────────────────────────────
router.get(   '/privacy/export',       authenticate, privacyCtrl.exportData);
router.delete('/privacy/delete',       authenticate, privacyCtrl.deleteAccount);
router.get(   '/privacy/consent-log',  authenticate, privacyCtrl.getConsentLog);

export default router;
