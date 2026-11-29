/**
 * LLM Gateway — CareerForge AI's central AI router.
 *
 * Features:
 *   • Multi-provider fallback: Gemini → Groq → OpenRouter → Ollama
 *   • Per-provider circuit breaker (3 failures in 5 min → skip 10 min)
 *   • SHA-256 response cache with configurable TTL
 *   • Per-user daily token quota (returns 429 when exceeded)
 *   • Automatic JSON validation + one-shot repair retry
 *   • PII masking before LLM call, restoration after
 *   • Demo Mode: return fixtures instead of calling providers
 *   • Latency + cost logging per request
 */
import crypto    from 'crypto';
import { env }   from '../config/env.js';
import logger    from '../utils/logger.js';
import { ApiError } from '../utils/ApiError.js';

import { geminiProvider }      from './providers/gemini.js';
import { groqProvider }        from './providers/groq.js';
import { openrouterProvider }  from './providers/openrouter.js';
import { ollamaProvider }      from './providers/ollama.js';
import { loadPrompt }          from './promptRegistry.js';
import { maskPII, restorePII } from './piiMasker.js';

// ─── Provider order ───────────────────────────────────────────────────────────

const ALL_PROVIDERS = [geminiProvider, groqProvider, openrouterProvider, ollamaProvider];

// ─── Circuit breaker state (in-memory, per process) ───────────────────────────

const _circuit = new Map();  // provider name → { failures: number, openUntil: Date|null }

const getCircuit = (name) => _circuit.get(name) || { failures: 0, openUntil: null };

const recordSuccess = (name) => _circuit.set(name, { failures: 0, openUntil: null });

const recordFailure = (name) => {
  const c = getCircuit(name);
  const failures = c.failures + 1;
  const openUntil = failures >= 3 ? new Date(Date.now() + 10 * 60 * 1000) : null;
  _circuit.set(name, { failures, openUntil });
  if (openUntil) logger.warn({ provider: name, openUntil }, 'Circuit breaker OPEN');
};

const isCircuitOpen = (name) => {
  const c = getCircuit(name);
  if (!c.openUntil) return false;
  if (new Date() > c.openUntil) {
    _circuit.set(name, { failures: 0, openUntil: null }); // auto-reset
    return false;
  }
  return true;
};

// ─── Minimal in-memory cache (production should use MongoDB LLMCache) ─────────

const _cache = new Map();  // hash → { text, expiry }

const cacheGet = (hash) => {
  const entry = _cache.get(hash);
  if (!entry) return null;
  if (Date.now() > entry.expiry) { _cache.delete(hash); return null; }
  return entry.text;
};

const cacheSet = (hash, text, ttlSeconds = 86400) => {
  _cache.set(hash, { text, expiry: Date.now() + ttlSeconds * 1000 });
};

// ─── Per-user in-memory quota (MVP — Phase 5) ─────────────────────────────────

const _quota = new Map();  // userId → { tokens: number, date: string }
const DAILY_TOKEN_LIMIT = parseInt(process.env.USER_DAILY_TOKEN_LIMIT || '50000', 10);

const checkAndUpdateQuota = (userId, tokenCount) => {
  const today = new Date().toISOString().slice(0, 10);
  const q = _quota.get(userId) || { tokens: 0, date: today };
  if (q.date !== today) { q.tokens = 0; q.date = today; }   // new day reset
  if (q.tokens + tokenCount > DAILY_TOKEN_LIMIT) return false;
  q.tokens += tokenCount;
  _quota.set(userId, q);
  return true;
};

const getQuotaRemaining = (userId) => {
  const today = new Date().toISOString().slice(0, 10);
  const q = _quota.get(userId) || { tokens: 0, date: today };
  if (q.date !== today) return DAILY_TOKEN_LIMIT;
  return Math.max(0, DAILY_TOKEN_LIMIT - q.tokens);
};

// ─── Demo fixtures ─────────────────────────────────────────────────────────────

const _demoFixtures = new Map();

export const registerDemoFixture = (promptName, fixture) => {
  _demoFixtures.set(promptName, fixture);
};

// ─── JSON repair loop ──────────────────────────────────────────────────────────

const tryParseJSON = (text) => {
  // Strip markdown code fences if present
  const cleaned = text.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim();
  try { return JSON.parse(cleaned); } catch { return null; }
};

const repairJSON = async (rawText, schema, provider, prompt, opts) => {
  const repairPrompt = `${prompt}

Your previous response was not valid JSON. Error context:
---
${rawText.slice(0, 500)}
---
Please respond ONLY with valid JSON matching this schema. No explanation, no markdown, no code fences.`;

  const result = await provider.generate(repairPrompt, opts);
  return tryParseJSON(result.text);
};

// ─── Main Gateway ─────────────────────────────────────────────────────────────

/**
 * Generate a response from the LLM Gateway.
 *
 * @param {object} params
 * @param {string}  params.promptName    - Prompt template name (e.g. 'resume_analysis')
 * @param {string}  [params.promptVersion='v1']
 * @param {object}  [params.variables={}] - Variables to inject into the template
 * @param {object}  [params.zodSchema]    - Zod schema for JSON output validation
 * @param {string}  [params.userId]       - For quota tracking
 * @param {number}  [params.cacheTTL=86400] - Cache TTL in seconds (0 = no cache)
 * @param {object}  [params.opts={}]      - Provider options (model, temperature, maxTokens)
 * @returns {Promise<{ data: any, fromCache: boolean, provider: string, tokens: object }>}
 */
export const generate = async ({
  promptName,
  promptVersion = 'v1',
  variables     = {},
  zodSchema     = null,
  userId        = 'anonymous',
  cacheTTL      = 86400,
  opts          = {},
}) => {
  // 1. Demo Mode — return fixture immediately
  if ((env.DEMO_MODE || process.env.DEMO_MODE === 'true') && _demoFixtures.has(promptName)) {
    logger.debug({ promptName }, 'Demo Mode: returning fixture');
    return { data: _demoFixtures.get(promptName), fromCache: false, provider: 'demo', tokens: {} };
  }

  // 2. Load + render prompt
  const prompt = loadPrompt(promptName, promptVersion, variables);

  // 3. PII masking
  const { maskedText, mapping } = maskPII(prompt);

  // 4. Cache lookup
  const cacheHash = crypto.createHash('sha256')
    .update(`${promptName}:${promptVersion}:${JSON.stringify(variables)}`)
    .digest('hex');

  if (cacheTTL > 0) {
    const cached = cacheGet(cacheHash);
    if (cached) {
      logger.debug({ promptName, cacheHash: cacheHash.slice(0, 8) }, 'Cache HIT');
      const parsed = zodSchema ? tryParseJSON(cached) : cached;
      return { data: parsed ?? cached, fromCache: true, provider: 'cache', tokens: {} };
    }
    logger.debug({ promptName, cacheHash: cacheHash.slice(0, 8) }, 'Cache MISS');
  }

  // 5. Try providers in order
  const availableProviders = ALL_PROVIDERS.filter(p => p.isAvailable() && !isCircuitOpen(p.name));

  if (availableProviders.length === 0) {
    if ((env.DEMO_MODE || process.env.DEMO_MODE === 'true' || process.env.ALLOW_DEMO_FALLBACK === 'true') && _demoFixtures.has(promptName)) {
      logger.warn({ promptName }, 'No live LLM providers available — falling back to cached demo fixture');
      return { data: _demoFixtures.get(promptName), fromCache: false, provider: 'demo-fallback', tokens: {} };
    }
    throw ApiError.internal('No LLM providers available. Check your API keys in .env');
  }

  let lastError = null;
  for (const provider of availableProviders) {
    const start = Date.now();
    try {
      logger.debug({ provider: provider.name, promptName }, 'Calling LLM provider');

      const result = await provider.generate(maskedText, opts);
      recordSuccess(provider.name);

      // 6. Quota check + update
      const totalTokens = result.usage.inputTokens + result.usage.outputTokens;
      if (!checkAndUpdateQuota(userId, totalTokens)) {
        throw ApiError.tooManyRequests(`Daily AI quota exceeded. Resets at midnight. Remaining: 0 tokens`);
      }

      const latency = Date.now() - start;
      logger.info({ provider: provider.name, promptName, latency, tokens: result.usage }, 'LLM call success');

      // 7. Restore PII in response
      const restoredText = restorePII(result.text, mapping);

      // 8. JSON validation / repair loop
      let data;
      if (zodSchema) {
        data = tryParseJSON(restoredText);
        if (!data) {
          logger.warn({ provider: provider.name, promptName }, 'JSON parse failed — attempting repair');
          data = await repairJSON(restoredText, zodSchema, provider, maskedText, opts);
          if (!data) {
            logger.error({ provider: provider.name, promptName }, 'JSON repair failed — returning raw text');
            data = { raw: restoredText, _basicMode: true };
          }
        }
        // Zod validation
        if (zodSchema && data && !data._basicMode) {
          const parsed = zodSchema.safeParse(data);
          if (!parsed.success) {
            logger.warn({ errors: parsed.error.issues }, 'Zod validation failed on LLM output');
            data._validationWarnings = parsed.error.issues.map(i => i.message);
          } else {
            data = parsed.data;
          }
        }
      } else {
        data = restoredText;
      }

      // 9. Cache the raw text
      if (cacheTTL > 0) cacheSet(cacheHash, restoredText, cacheTTL);

      return { data, fromCache: false, provider: provider.name, tokens: result.usage };

    } catch (err) {
      if (err.isOperational) throw err;  // rethrow ApiErrors (quota exceeded etc.)

      const latency = Date.now() - start;
      const isRateLimit = err.status === 429 || err.message?.includes('429');
      const isServerErr = err.status >= 500 || err.message?.includes('5');

      logger.warn({ provider: provider.name, promptName, latency, error: err.message }, 'LLM provider error — trying next');

      if (isRateLimit || isServerErr) recordFailure(provider.name);

      lastError = err;
    }
  }

  if ((env.DEMO_MODE || process.env.DEMO_MODE === 'true' || process.env.ALLOW_DEMO_FALLBACK === 'true') && _demoFixtures.has(promptName)) {
    logger.warn({ promptName, error: lastError?.message }, 'All LLM providers failed — serving cached demo fixture');
    return { data: _demoFixtures.get(promptName), fromCache: false, provider: 'demo-fallback', tokens: {} };
  }

  throw ApiError.internal(`All LLM providers failed. Last error: ${lastError?.message}`);
};

/**
 * Direct raw-prompt helper for services that assemble custom prompts (e.g., cover letters).
 * Supports Demo Mode, PII masking, circuit breakers, and provider fallback.
 */
export const callLLM = async ({ prompt, maxTokens = 600, temperature = 0.7 } = {}) => {
  if (!prompt) throw ApiError.badRequest('Prompt is required');

  if (env.DEMO_MODE || process.env.DEMO_MODE === 'true') {
    const fallback = _demoFixtures.get('cover_letter') || _demoFixtures.get('coach_chat');
    if (fallback) {
      const text = typeof fallback === 'string' ? fallback : fallback.response || JSON.stringify(fallback);
      return { content: text, text, provider: 'demo' };
    }
  }

  const { maskedText, mapping } = maskPII(prompt);
  const availableProviders = ALL_PROVIDERS.filter(p => p.isAvailable() && !isCircuitOpen(p.name));
  if (availableProviders.length === 0) {
    throw ApiError.internal('No LLM providers available');
  }

  let lastError = null;
  for (const provider of availableProviders) {
    try {
      const result = await provider.generate(maskedText, { maxTokens, temperature });
      recordSuccess(provider.name);
      const text = restorePII(result.text, mapping);
      return { content: text, text, provider: provider.name, usage: result.usage };
    } catch (err) {
      recordFailure(provider.name);
      lastError = err;
    }
  }

  throw ApiError.internal(`All LLM providers failed. Last error: ${lastError?.message}`);
};

// ─── Exports ──────────────────────────────────────────────────────────────────

export const llmGateway = {
  generate,
  getQuotaRemaining,
  getCircuitStatus: () => Object.fromEntries(
    ALL_PROVIDERS.map(p => [p.name, { ...getCircuit(p.name), available: p.isAvailable() }])
  ),
  getCacheStats: () => ({ size: _cache.size }),
};
