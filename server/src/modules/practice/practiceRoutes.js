import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './practiceController.js';

const router = Router();

router.get('/questions',        authenticate, ctrl.getQuestions);
router.post('/start-quiz',      authenticate, ctrl.startQuiz);
router.post('/submit-answer',   authenticate, ctrl.submitAnswer);
router.post('/submit-quiz',     authenticate, ctrl.submitQuiz);
router.get('/mastery',          authenticate, ctrl.getMastery);
router.post('/code/review',     authenticate, ctrl.reviewCode);
router.get('/flashcards',       authenticate, ctrl.getFlashcards);
router.get('/stats',            authenticate, ctrl.getStats);

export default router;
