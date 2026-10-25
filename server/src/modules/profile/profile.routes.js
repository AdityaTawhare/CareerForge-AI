/**
 * Profile Routes — Phase 8
 * Endpoints for Student Profile, GitHub Import, and Skill Passport.
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as profileController from './profile.controller.js';

const router = Router();

/**
 * @swagger
 * /api/profiles/me:
 *   get:
 *     summary: Get aggregated student profile
 *     tags: [Profile]
 *     security: [{ cookieAuth: [] }]
 */
router.get('/me', authenticate, profileController.getProfile);

/**
 * @swagger
 * /api/profiles/me:
 *   put:
 *     summary: Update student profile
 *     tags: [Profile]
 *     security: [{ cookieAuth: [] }]
 */
router.put('/me', authenticate, profileController.updateProfile);

/**
 * @swagger
 * /api/profiles/github-import:
 *   post:
 *     summary: Import public GitHub repositories and map to skills
 *     tags: [Profile]
 *     security: [{ cookieAuth: [] }]
 */
router.post('/github-import', authenticate, profileController.importGitHub);

/**
 * @swagger
 * /api/profiles/skill-passport:
 *   get:
 *     summary: Get verified Skill Passport
 *     tags: [Profile]
 *     security: [{ cookieAuth: [] }]
 */
router.get('/skill-passport', authenticate, profileController.getSkillPassport);

export default router;
