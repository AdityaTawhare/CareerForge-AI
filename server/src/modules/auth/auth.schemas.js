import { z } from 'zod';

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password too long')
  .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Must contain at least one number');

export const signupSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50).trim(),
  lastName:  z.string().min(1, 'Last name is required').max(50).trim(),
  email:     z.string().email('Invalid email address').toLowerCase().trim(),
  password,
});

export const loginSchema = z.object({
  email:    z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword:     password,
});

export const onboardingSchema = z.object({
  // Step 1: Personal
  college:  z.string().min(1).max(200).trim().optional(),
  branch:   z.string().min(1).max(100).trim().optional(),
  year:     z.number().int().min(1).max(5).optional(),
  phone:    z.string().max(20).trim().optional(),

  // Step 2: Academic
  cgpa:      z.number().min(0).max(10).optional(),
  backlogs:  z.number().int().min(0).optional(),

  // Step 3: Goals
  preferredRoles:     z.array(z.string()).max(10).optional(),
  targetCompanies:    z.array(z.string()).max(10).optional(),
  careerInterests:    z.array(z.string()).max(10).optional(),

  // Step 4: Self-assessed skills (map of skillId → rating 1-5)
  selfAssessedSkills: z.record(z.string(), z.number().int().min(1).max(5)).optional(),

  // Step 5: Preferences
  theme:    z.enum(['light', 'dark', 'system']).optional(),
  language: z.string().max(10).optional(),

  // Step 6: Consent
  termsAccepted:   z.boolean(),
  privacyAccepted: z.boolean(),
  aiProcessing:    z.boolean(),
});
