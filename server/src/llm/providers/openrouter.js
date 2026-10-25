/**
 * OpenRouter provider — proxy to 100+ models (Claude, Mistral, Gemma, etc.)
 * Used as second fallback. Free tier available on many models.
 */
import { env } from '../../config/env.js';
import logger from '../../utils/logger.js';

/**
 * @implements {LLMProvider}
 */
export const openrouterProvider = {
  name: 'openrouter',

  isAvailable() {
    return Boolean(env.OPENROUTER_API_KEY);
  },

  /**
   * @param {string} prompt
   * @param {{ model?: string, temperature?: number, maxTokens?: number }} opts
   * @returns {Promise<{ text: string, usage: { inputTokens: number, outputTokens: number } }>}
   */
  async generate(prompt, opts = {}) {
    if (!env.OPENROUTER_API_KEY) throw new Error('OpenRouter API key not configured');

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization':  `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type':   'application/json',
        'HTTP-Referer':   'https://careerforge.ai',
        'X-Title':        'CareerForge AI',
      },
      body: JSON.stringify({
        model:       opts.model       || 'google/gemma-3-27b-it:free',
        temperature: opts.temperature ?? 0.3,
        max_tokens:  opts.maxTokens   ?? 4096,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`OpenRouter ${res.status}: ${errBody}`);
    }

    const data = await res.json();
    const text  = data.choices?.[0]?.message?.content || '';
    const usage = data.usage || {};

    logger.debug({ provider: 'openrouter', model: data.model, inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens }, 'OpenRouter response');

    return {
      text,
      usage: {
        inputTokens:  usage.prompt_tokens     || 0,
        outputTokens: usage.completion_tokens || 0,
      },
    };
  },
};
