/**
 * Analytics Controller — Phase 15
 * Performance dashboard, weakness ranking, comparison, improvement loop
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as svc         from './analyticsService.js';

export const getPerformance = asyncHandler(async (req, res) => {
  const data = await svc.getPerformanceDashboard(req.user.id, req.query);
  res.json(ApiResponse.success(data));
});

export const getWeaknesses = asyncHandler(async (req, res) => {
  const data = await svc.getRankedWeaknesses(req.user.id, req.query);
  res.json(ApiResponse.success(data));
});

export const getComparison = asyncHandler(async (req, res) => {
  const data = await svc.getMockComparison(req.user.id, req.query);
  res.json(ApiResponse.success(data));
});

export const improvementLoop = asyncHandler(async (req, res) => {
  const data = await svc.processImprovementLoop(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Improvement loop processed'));
});

