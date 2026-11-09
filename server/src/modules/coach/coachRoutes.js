import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './coachController.js';

const router = Router();

router.post('/chat',    authenticate, ctrl.sendMessage);
router.get('/history', authenticate, ctrl.getHistory);
router.delete('/history', authenticate, ctrl.clearHistory);

export default router;

