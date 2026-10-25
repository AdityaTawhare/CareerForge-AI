/**
 * Gap Routes — Phase 10
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './gap.controller.js';

const router = Router();

/**
 * @swagger
 * /api/gap/analyze:
 *   post:
 *     summary: Run full gap analysis for user's active journey
 *     tags: [Gap]
 *     security: [{ cookieAuth: [] }]
 */
router.post('/analyze', authenticate, ctrl.analyze);

/**
 * @swagger
 * /api/gap/me:
 *   get:
 *     summary: Get latest gap report for current user
 *     tags: [Gap]
 */
router.get('/me', authenticate, ctrl.getMyReport);

/**
 * @swagger
 * /api/gap/:journeyId:
 *   get:
 *     summary: Get gap report by journey ID
 *     tags: [Gap]
 */
router.get('/:journeyId', authenticate, ctrl.getReport);

/**
 * @swagger
 * /api/gap/:journeyId/graph:
 *   get:
 *     summary: Get knowledge graph data for React Flow
 *     tags: [Gap]
 */
router.get('/:journeyId/graph', authenticate, ctrl.getGraph);

export default router;
