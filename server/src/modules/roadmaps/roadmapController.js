/**
 * Roadmap Controller — Phase 11 + Phase 15
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as svc         from './roadmapService.js';

export const generate = asyncHandler(async (req, res) => {
  const { journeyId, dailyHours, deadline } = req.body;
  const result = await svc.generateRoadmap(req.user.id, { journeyId, dailyHours, deadline });
  res.json(ApiResponse.success(result, 'Roadmap generated successfully'));
});

export const getByJourney = asyncHandler(async (req, res) => {
  const result = await svc.getRoadmap(req.user.id, req.params.journeyId);
  res.json(ApiResponse.success(result));
});

export const getMy = asyncHandler(async (req, res) => {
  const result = await svc.getRoadmap(req.user.id, null);
  res.json(ApiResponse.success(result));
});

export const updateTask = asyncHandler(async (req, res) => {
  const { status, feedback, timeSpent } = req.body;
  const result = await svc.updateTask(req.user.id, req.params.id, req.params.taskId, { status, feedback, timeSpent });
  res.json(ApiResponse.success(result, 'Task updated'));
});

export const replan = asyncHandler(async (req, res) => {
  const result = await svc.replan(req.user.id, req.params.id);
  res.json(ApiResponse.success(result, `Re-planned ${result.rescheduled} tasks`));
});

export const getProgress = asyncHandler(async (req, res) => {
  const result = await svc.getProgress(req.user.id, req.params.id);
  res.json(ApiResponse.success(result));
});

export const getGraph = asyncHandler(async (req, res) => {
  const result = await svc.getDependencyGraph(req.user.id, req.params.id);
  res.json(ApiResponse.success(result));
});

// Phase 15 — Improvement Roadmap (Roadmap 2)
export const generateImprovement = asyncHandler(async (req, res) => {
  const { weaknesses, mockSessionId, strategy, loopIteration } = req.body;
  const result = await svc.generateImprovementRoadmap(req.user.id, { weaknesses, mockSessionId, strategy, loopIteration });
  res.json(ApiResponse.success(result, 'Improvement Roadmap generated'));
});
