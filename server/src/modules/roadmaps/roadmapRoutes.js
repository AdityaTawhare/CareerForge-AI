/**
 * Roadmap Routes — Phase 11
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './roadmapController.js';

const router = Router();

router.post('/generate',              authenticate, ctrl.generate);
router.get('/me',                     authenticate, ctrl.getMy);
router.get('/:journeyId',             authenticate, ctrl.getByJourney);
router.put('/:id/task/:taskId',       authenticate, ctrl.updateTask);
router.post('/:id/replan',            authenticate, ctrl.replan);
router.get('/:id/progress',           authenticate, ctrl.getProgress);
router.get('/:id/graph',              authenticate, ctrl.getGraph);

export default router;
