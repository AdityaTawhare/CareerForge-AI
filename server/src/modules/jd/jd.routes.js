/**
 * JD Routes — Phase 9
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './jd.controller.js';

const router = Router();

/**
 * @swagger
 * /api/jd/parse:
 *   post:
 *     summary: Parse raw JD text with LLM and return structured data
 *     tags: [JD]
 *     security: [{ cookieAuth: [] }]
 */
router.post('/parse', authenticate, ctrl.parseJD);

/**
 * @swagger
 * /api/jd:
 *   get:
 *     summary: List all saved JDs for the current user
 *     tags: [JD]
 */
router.get('/', authenticate, ctrl.listJDs);

/**
 * @swagger
 * /api/jd:
 *   post:
 *     summary: Save a parsed JD
 *     tags: [JD]
 */
router.post('/', authenticate, ctrl.saveJD);

/**
 * @swagger
 * /api/jd/:id:
 *   get:
 *     summary: Get a specific saved JD
 *     tags: [JD]
 */
router.get('/:id', authenticate, ctrl.getJD);

export default router;
