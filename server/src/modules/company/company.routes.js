/**
 * Company Routes — Phase 9
 * Endpoints for Company DNA, round voting, and admin KB editor.
 */
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as ctrl from './company.controller.js';

const router = Router();

// ─── Public / Authenticated ───────────────────────────────────────────────────

/**
 * @swagger
 * /api/companies:
 *   get:
 *     summary: List companies (search + paginate)
 *     tags: [Companies]
 *     security: [{ cookieAuth: [] }]
 */
router.get('/', authenticate, ctrl.listCompanies);

/**
 * @swagger
 * /api/companies/search:
 *   get:
 *     summary: Search company — returns KB match or AI draft
 *     tags: [Companies]
 *     security: [{ cookieAuth: [] }]
 */
router.get('/search', authenticate, ctrl.searchOrDraft);

/**
 * @swagger
 * /api/companies/slug/:slug:
 *   get:
 *     summary: Get company details by slug
 *     tags: [Companies]
 */
router.get('/slug/:slug', authenticate, ctrl.getCompanyBySlug);

/**
 * @swagger
 * /api/companies/:id:
 *   get:
 *     summary: Get company details + rounds by ID
 *     tags: [Companies]
 */
router.get('/:id', authenticate, ctrl.getCompany);

/**
 * @swagger
 * /api/companies/:id/vote:
 *   post:
 *     summary: Vote "correct" or "incorrect" on company data
 *     tags: [Companies]
 */
router.post('/:id/vote', authenticate, ctrl.voteOnCompany);

/**
 * @swagger
 * /api/companies/:id/rounds/:roundId/vote:
 *   post:
 *     summary: Vote on a specific interview round
 *     tags: [Companies]
 */
router.post('/:id/rounds/:roundId/vote', authenticate, ctrl.voteOnRound);

// ─── Admin — KB Editor ────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/companies:
 *   post:
 *     summary: Create a new company (admin)
 *     tags: [Companies]
 */
router.post('/', authenticate, authorize('admin'), ctrl.createCompany);

/**
 * @swagger
 * /api/companies/:id:
 *   put:
 *     summary: Update company info (admin)
 *     tags: [Companies]
 */
router.put('/:id', authenticate, authorize('admin'), ctrl.updateCompany);

/**
 * @swagger
 * /api/companies/:id/rounds:
 *   post:
 *     summary: Create or update a company round (admin)
 *     tags: [Companies]
 */
router.post('/:id/rounds', authenticate, authorize('admin'), ctrl.upsertRound);

/**
 * @swagger
 * /api/companies/:id/rounds/:roundId:
 *   delete:
 *     summary: Delete a round (admin)
 *     tags: [Companies]
 */
router.delete('/:id/rounds/:roundId', authenticate, authorize('admin'), ctrl.deleteRound);

export default router;
