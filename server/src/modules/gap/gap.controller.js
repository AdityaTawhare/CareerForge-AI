/**
 * Gap Controller — Phase 10
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as gapService  from './gap.service.js';

export const analyze = asyncHandler(async (req, res) => {
  const { journeyId, jdId, companyId } = req.body;
  const result = await gapService.runGapAnalysis(req.user.id, { journeyId, jdId, companyId });
  res.json(ApiResponse.success(result, 'Gap analysis complete'));
});

export const getReport = asyncHandler(async (req, res) => {
  const report = await gapService.getGapReport(req.user.id, req.params.journeyId);
  res.json(ApiResponse.success({ report }));
});

export const getMyReport = asyncHandler(async (req, res) => {
  const report = await gapService.getGapReport(req.user.id, null);
  res.json(ApiResponse.success({ report }));
});

export const getGraph = asyncHandler(async (req, res) => {
  const graph = await gapService.getGraphData(req.user.id, req.params.journeyId);
  res.json(ApiResponse.success({ graph }));
});
