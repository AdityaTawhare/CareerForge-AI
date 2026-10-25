import { Router } from 'express';
import { z }      from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler }           from '../utils/asyncHandler.js';
import { ApiResponse }            from '../utils/ApiResponse.js';
import { ApiError }               from '../utils/ApiError.js';
import { llmGateway }             from './gateway.js';

const router = Router();

// ─── Schema ───────────────────────────────────────────────────────────────────

const generateSchema = z.object({
  promptName:    z.string().min(1),
  promptVersion: z.string().optional().default('v1'),
  variables:     z.record(z.string(), z.unknown()).optional().default({}),
  cacheTTL:      z.number().int().min(0).optional().default(86400),
  opts:          z.object({
    model:       z.string().optional(),
    temperature: z.number().min(0).max(2).optional(),
    maxTokens:   z.number().int().min(1).max(8192).optional(),
  }).optional().default({}),
});

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/ai/generate:
 *   post:
 *     summary: Send prompt through LLM Gateway
 *     tags: [AI]
 *     security: [{ cookieAuth: [] }]
 */
router.post('/generate', authenticate, asyncHandler(async (req, res) => {
  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) throw ApiError.badRequest('Invalid request', parsed.error.issues);

  const { promptName, promptVersion, variables, cacheTTL, opts } = parsed.data;

  const result = await llmGateway.generate({
    promptName,
    promptVersion,
    variables,
    userId: req.user.id,
    cacheTTL,
    opts,
  });

  res.json(ApiResponse.success(result));
}));

/**
 * @swagger
 * /api/ai/quota:
 *   get:
 *     summary: Get user's remaining daily AI quota
 *     tags: [AI]
 */
router.get('/quota', authenticate, asyncHandler(async (req, res) => {
  const remaining = llmGateway.getQuotaRemaining(req.user.id);
  res.json(ApiResponse.success({ remaining, unit: 'tokens' }));
}));

/**
 * @swagger
 * /api/ai/health:
 *   get:
 *     summary: Provider status, cache stats (admin only)
 *     tags: [AI]
 */
router.get('/health', authenticate, authorize('admin'), asyncHandler(async (_req, res) => {
  const circuitStatus = llmGateway.getCircuitStatus();
  const cacheStats    = llmGateway.getCacheStats();

  res.json(ApiResponse.success({
    providers:  circuitStatus,
    cache:      cacheStats,
    demoMode:   process.env.DEMO_MODE === 'true',
    timestamp:  new Date().toISOString(),
  }));
}));

/**
 * @swagger
 * /api/ai/demo-mode:
 *   put:
 *     summary: Toggle Demo Mode (admin only)
 *     tags: [AI]
 */
router.put('/demo-mode', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const { enabled } = req.body;
  // In production this would persist to DB; for now update process env
  process.env.DEMO_MODE = enabled ? 'true' : 'false';
  res.json(ApiResponse.success({ demoMode: enabled }, `Demo Mode ${enabled ? 'enabled' : 'disabled'}`));
}));

export default router;
