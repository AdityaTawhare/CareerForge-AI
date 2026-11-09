import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './passportController.js';

const router = Router();

router.post('/generate', authenticate, ctrl.generate);
router.delete('/revoke', authenticate, ctrl.revoke);
router.get('/:token',               ctrl.getPublic); // public — no auth

export default router;

