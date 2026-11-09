/**
 * Readiness Controller — Phase 16
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as svc         from './readinessService.js';

export const assess = asyncHandler(async (req, res) => {
  const data = await svc.assessReadiness(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Readiness assessed'));
});

export const getLatest = asyncHandler(async (req, res) => {
  const data = await svc.getLatestReadiness(req.user.id);
  res.json(ApiResponse.success(data));
});

export const override = asyncHandler(async (req, res) => {
  const data = await svc.overrideReadiness(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Readiness overridden — override logged'));
});

export const getFinalPrep = asyncHandler(async (req, res) => {
  const data = await svc.getFinalPrep(req.user.id);
  res.json(ApiResponse.success(data));
});

export const generateCoverLetter = asyncHandler(async (req, res) => {
  const data = await svc.generateCoverLetter(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Cover letter generated'));
});

