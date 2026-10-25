/**
 * Company Controller — Phase 9
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse }  from '../../utils/ApiResponse.js';
import * as companyService from './company.service.js';

export const listCompanies = asyncHandler(async (req, res) => {
  const { search = '', limit = 30, offset = 0 } = req.query;
  const result = await companyService.listCompanies({
    search,
    limit: parseInt(limit),
    offset: parseInt(offset),
  });
  res.json(ApiResponse.success(result));
});

export const searchOrDraft = asyncHandler(async (req, res) => {
  const { name, role } = req.query;
  if (!name) return res.status(400).json(ApiResponse.error('Company name is required'));
  const result = await companyService.searchOrDraftCompany(name, role, req.user.id);
  res.json(ApiResponse.success(result));
});

export const getCompany = asyncHandler(async (req, res) => {
  const result = await companyService.getCompany(req.params.id);
  res.json(ApiResponse.success(result));
});

export const getCompanyBySlug = asyncHandler(async (req, res) => {
  const result = await companyService.getCompanyBySlug(req.params.slug);
  res.json(ApiResponse.success(result));
});

export const voteOnCompany = asyncHandler(async (req, res) => {
  const { vote } = req.body;
  const result = await companyService.voteOnCompany(req.params.id, vote);
  res.json(ApiResponse.success(result, 'Vote recorded'));
});

export const voteOnRound = asyncHandler(async (req, res) => {
  const { vote } = req.body;
  const result = await companyService.voteOnRound(req.params.roundId, vote);
  res.json(ApiResponse.success(result, 'Vote recorded'));
});

// ─── Admin ───────────────────────────────────────────────────────────────────

export const createCompany = asyncHandler(async (req, res) => {
  const company = await companyService.createCompany(req.body);
  res.status(201).json(ApiResponse.success({ company }, 'Company created'));
});

export const updateCompany = asyncHandler(async (req, res) => {
  const company = await companyService.updateCompany(req.params.id, req.body);
  res.json(ApiResponse.success({ company }, 'Company updated'));
});

export const upsertRound = asyncHandler(async (req, res) => {
  const round = await companyService.upsertRound(req.params.id, req.body);
  res.json(ApiResponse.success({ round }, 'Round saved'));
});

export const deleteRound = asyncHandler(async (req, res) => {
  const result = await companyService.deleteRound(req.params.roundId);
  res.json(ApiResponse.success(result, 'Round deleted'));
});
