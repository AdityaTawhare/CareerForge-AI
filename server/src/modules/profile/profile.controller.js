/**
 * Profile Controller — Phase 8
 */
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as profileService from './profile.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  const data = await profileService.getStudentProfile(req.user.id);
  res.json(ApiResponse.success(data));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.updateStudentProfile(req.user.id, req.body);
  res.json(ApiResponse.success({ profile }, 'Profile updated successfully'));
});

export const importGitHub = asyncHandler(async (req, res) => {
  const { githubUsername, token } = req.body;
  const result = await profileService.importGitHubData(req.user.id, { githubUsername, token });
  res.json(ApiResponse.success(result, 'GitHub repository data successfully imported and mapped to skills'));
});

export const getSkillPassport = asyncHandler(async (req, res) => {
  const passport = await profileService.getSkillPassport(req.user.id);
  res.json(ApiResponse.success(passport));
});
