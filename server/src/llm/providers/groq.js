/**
 * Groq provider (LLaMA 3 via Groq Cloud — extremely fast inference).
 * Free tier: 30 req/min, 6000 tokens/min.
 */
import Groq from 'groq-sdk';
import { env } from '../../config/env.js';
import logger from '../../utils/logger.js';

let _client = null;

const getClient = () => {
  if (!env.GROQ_API_KEY) return null;
  if (!_client) _client = new Groq({ apiKey: env.GROQ_API_KEY });
  return _client;
};

/**
 * @implements {LLMProvider}
 */
export const groqProvider = {
  name: 'groq',

  isAvailable() {
    return Boolean(env.GROQ_API_KEY);
  },

  /**
   * @param {string} prompt
   * @param {{ model?: string, temperature?: number, maxTokens?: number }} opts
   * @returns {Promise<{ text: string, usage: { inputTokens: number, outputTokens: number } }>}
   */
  async generate(prompt, opts = {}) {
    const client = getClient();
    if (!client) throw new Error('Groq API key not configured');

    const completion = await client.chat.completions.create({
      model:       opts.model       || 'llama-3.3-70b-versatile',
      temperature: opts.temperature ?? 0.3,
      max_tokens:  opts.maxTokens   ?? 4096,
      messages: [{ role: 'user', content: prompt }],
    });

    const text  = completion.choices[0]?.message?.content || '';
    const usage = completion.usage || {};

    logger.debug({ provider: 'groq', model: completion.model, inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens }, 'Groq response');

    return {
      text,
      usage: {
        inputTokens:  usage.prompt_tokens     || 0,
        outputTokens: usage.completion_tokens || 0,
      },
    };
  },
};
