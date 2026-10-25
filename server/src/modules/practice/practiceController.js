import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as svc         from './practiceService.js';

export const getQuestions  = asyncHandler(async (req, res) => {
  const { type, topic, difficulty, count } = req.query;
  const data = await svc.getQuestions({ type, topic, difficulty, count: +count || 10 });
  res.json(ApiResponse.success({ questions: data }));
});

export const startQuiz     = asyncHandler(async (req, res) => {
  const data = await svc.startQuiz(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Quiz started'));
});

export const submitAnswer  = asyncHandler(async (req, res) => {
  const data = await svc.submitAnswer(req.user.id, req.body);
  res.json(ApiResponse.success(data));
});

export const submitQuiz    = asyncHandler(async (req, res) => {
  const data = await svc.submitQuiz(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Quiz submitted'));
});

export const getMastery    = asyncHandler(async (req, res) => {
  const data = await svc.getMastery(req.user.id);
  res.json(ApiResponse.success({ mastery: data }));
});

export const reviewCode    = asyncHandler(async (req, res) => {
  const data = await svc.reviewCode(req.user.id, req.body);
  res.json(ApiResponse.success(data));
});

export const getFlashcards = asyncHandler(async (req, res) => {
  const { topic, count } = req.query;
  const data = await svc.getFlashcards(req.user.id, { topic, count: +count || 10 });
  res.json(ApiResponse.success({ cards: data }));
});

export const getStats      = asyncHandler(async (req, res) => {
  const data = await svc.getStats(req.user.id);
  res.json(ApiResponse.success(data));
});
