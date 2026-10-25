/**
 * Ollama provider — local LLM inference (Llama 3.2, Gemma 2, etc.)
 * Last resort fallback. Optional — only used if OLLAMA_BASE_URL is set.
 */
import { env } from '../../config/env.js';
import logger from '../../utils/logger.js';

/**
 * @implements {LLMProvider}
 */
export const ollamaProvider = {
  name: 'ollama',

  isAvailable() {
    return Boolean(env.OLLAMA_BASE_URL);
  },

  /**
   * @param {string} prompt
   * @param {{ model?: string, temperature?: number, maxTokens?: number }} opts
   * @returns {Promise<{ text: string, usage: { inputTokens: number, outputTokens: number } }>}
   */
  async generate(prompt, opts = {}) {
    const baseUrl = env.OLLAMA_BASE_URL || 'http://localhost:11434';

    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model:  opts.model       || 'llama3.2',
        prompt,
        stream: false,
        options: {
          temperature: opts.temperature ?? 0.3,
          num_predict: opts.maxTokens  ?? 4096,
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Ollama ${res.status}: ${errBody}`);
    }

    const data = await res.json();
    const text  = data.response || '';

    logger.debug({ provider: 'ollama', model: data.model, evalCount: data.eval_count }, 'Ollama response');

    return {
      text,
      usage: {
        inputTokens:  data.prompt_eval_count || 0,
        outputTokens: data.eval_count        || 0,
      },
    };
  },
};
