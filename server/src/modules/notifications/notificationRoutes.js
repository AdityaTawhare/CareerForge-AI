import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './notificationController.js';

const router = Router();

router.get('/',              authenticate, ctrl.getAll);
router.put('/read-all',      authenticate, ctrl.markAllRead);
router.put('/:id/read',      authenticate, ctrl.markRead);
router.delete('/:id',        authenticate, ctrl.deleteOne);

export default router;

