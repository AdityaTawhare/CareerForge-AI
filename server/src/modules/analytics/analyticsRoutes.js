/**
 * Analytics & Performance Module — Phase 15
 * Routes: performance dashboard, weakness ranking, comparison, improvement loop
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './analyticsController.js';

const router = Router();

router.get('/performance',                    authenticate, ctrl.getPerformance);
router.get('/weaknesses',                     authenticate, ctrl.getWeaknesses);
router.get('/comparison',                     authenticate, ctrl.getComparison);
router.post('/improvement-loop',              authenticate, ctrl.improvementLoop);

export default router;

