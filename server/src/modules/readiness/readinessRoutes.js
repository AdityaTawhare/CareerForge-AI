/**
 * Readiness Routes — Phase 16
 * Company Readiness Assessment, Final Prep, Override
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './readinessController.js';

const router = Router();

router.post('/assess',          authenticate, ctrl.assess);
router.get('/',                 authenticate, ctrl.getLatest);
router.post('/override',        authenticate, ctrl.override);
router.get('/final-prep',       authenticate, ctrl.getFinalPrep);
router.post('/cover-letter',    authenticate, ctrl.generateCoverLetter);

export default router;

