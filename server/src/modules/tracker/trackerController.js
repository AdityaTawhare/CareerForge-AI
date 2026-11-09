/**
 * Job Tracker Controller — Phase 16
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as svc         from './trackerService.js';

export const getAll = asyncHandler(async (req, res) => {
  const data = await svc.getApplications(req.user.id, req.query);
  res.json(ApiResponse.success(data));
});

export const create = asyncHandler(async (req, res) => {
  const data = await svc.createApplication(req.user.id, req.body);
  res.json(ApiResponse.success(data, 'Application added'));
});

export const update = asyncHandler(async (req, res) => {
  const data = await svc.updateApplication(req.user.id, req.params.id, req.body);
  res.json(ApiResponse.success(data, 'Application updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await svc.deleteApplication(req.user.id, req.params.id);
  res.json(ApiResponse.success(null, 'Application deleted'));
});

export const moveColumn = asyncHandler(async (req, res) => {
  const data = await svc.moveApplication(req.user.id, req.params.id, req.body.status);
  res.json(ApiResponse.success(data, 'Moved'));
});

