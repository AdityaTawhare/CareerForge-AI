import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './mockController.js';

const router = Router();

router.post('/setup',                      authenticate, ctrl.setup);
router.post('/:sessionId/start',           authenticate, ctrl.start);
router.post('/:sessionId/answer',          authenticate, ctrl.submitAnswer);
router.post('/:sessionId/complete',        authenticate, ctrl.complete);
router.get('/:sessionId/evaluation',       authenticate, ctrl.getEval);
router.get('/:sessionId/transcript',       authenticate, ctrl.getTranscript);
router.get('/history',                     authenticate, ctrl.getHistory);

// Phase 14 — Voice & Behaviour Analytics
router.post('/:sessionId/metrics',         authenticate, ctrl.saveMetrics);
router.get('/:sessionId/metrics',          authenticate, ctrl.getMetrics);

export default router;
