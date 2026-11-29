import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as ctrl from './adminController.js';

const router = Router();

router.get('/cohort/analytics',   authenticate, authorize('admin'), ctrl.getCohortAnalytics);
router.get('/cohort/students',    authenticate, authorize('admin'), ctrl.getStudentList);
router.get('/cohort/weak-topics', authenticate, authorize('admin'), ctrl.getWeakTopics);
router.get('/evaluation',         authenticate, authorize('admin', 'mentor'), ctrl.getEvaluationReport);

export default router;

