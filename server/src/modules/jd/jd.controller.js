/**
 * JD Controller — Phase 9
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as jdService   from './jd.service.js';

export const parseJD = asyncHandler(async (req, res) => {
  const { rawText } = req.body;
  const parsed = await jdService.parseJD(req.user.id, rawText);
  res.json(ApiResponse.success({ parsed }, 'JD parsed successfully'));
});

export const saveJD = asyncHandler(async (req, res) => {
  const jd = await jdService.saveJD(req.user.id, req.body);
  res.status(201).json(ApiResponse.success({ jd }, 'Job description saved'));
});

export const getJD = asyncHandler(async (req, res) => {
  const jd = await jdService.getJD(req.user.id, req.params.id);
  res.json(ApiResponse.success({ jd }));
});

export const listJDs = asyncHandler(async (req, res) => {
  const jds = await jdService.listJDs(req.user.id);
  res.json(ApiResponse.success({ jds, count: jds.length }));
});
