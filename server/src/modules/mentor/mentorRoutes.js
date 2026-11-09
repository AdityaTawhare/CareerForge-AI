import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as ctrl from './mentorController.js';

const router = Router();

router.get('/students',              authenticate, authorize('mentor', 'admin'), ctrl.getStudents);
router.get('/students/:id/journey',  authenticate, authorize('mentor', 'admin'), ctrl.getStudentJourney);
router.post('/students/:id/feedback',authenticate, authorize('mentor', 'admin'), ctrl.addFeedback);

export default router;

