import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as svc         from './mockService.js';

export const setup       = asyncHandler(async (req, res) => {
  const data = await svc.setupMock(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Mock session created'));
});

export const start       = asyncHandler(async (req, res) => {
  const data = await svc.startSession(req.user.id, req.params.sessionId);
  res.json(ApiResponse.success(data, 'Mock started'));
});

export const submitAnswer = asyncHandler(async (req, res) => {
  const data = await svc.submitAnswer(req.user.id, req.params.sessionId, req.body);
  res.json(ApiResponse.success(data));
});

export const complete    = asyncHandler(async (req, res) => {
  const data = await svc.completeSession(req.user.id, req.params.sessionId);
  res.json(ApiResponse.success(data, 'Mock completed'));
});

export const getEval     = asyncHandler(async (req, res) => {
  const data = await svc.getEvaluation(req.user.id, req.params.sessionId);
  res.json(ApiResponse.success(data));
});

export const getHistory  = asyncHandler(async (req, res) => {
  const data = await svc.getHistory(req.user.id, req.query);
  res.json(ApiResponse.success(data));
});

export const getTranscript = asyncHandler(async (req, res) => {
  const data = await svc.getTranscript(req.user.id, req.params.sessionId);
  res.json(ApiResponse.success(data));
});

// Phase 14 — Voice & Behaviour Analytics
export const saveMetrics = asyncHandler(async (req, res) => {
  const data = await svc.saveMetrics(req.user.id, req.params.sessionId, req.body);
  res.json(ApiResponse.success(data, 'Metrics saved'));
});

export const getMetrics  = asyncHandler(async (req, res) => {
  const data = await svc.getMetrics(req.user.id, req.params.sessionId);
  res.json(ApiResponse.success(data));
});
