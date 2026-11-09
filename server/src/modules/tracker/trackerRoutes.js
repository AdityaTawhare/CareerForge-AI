/**
 * Job Tracker Routes — Phase 16
 * CRUD for job applications (Kanban)
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './trackerController.js';

const router = Router();

router.get('/',           authenticate, ctrl.getAll);
router.post('/',          authenticate, ctrl.create);
router.put('/:id',        authenticate, ctrl.update);
router.delete('/:id',     authenticate, ctrl.remove);
router.patch('/:id/move', authenticate, ctrl.moveColumn);

export default router;

