/**
 * Gemini provider (Google Generative AI SDK).
 * Model: gemini-2.5-flash (default) — fastest + cheapest for structured output.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../../config/env.js';
import logger from '../../utils/logger.js';

let _client = null;

const getClient = () => {
  if (!env.GEMINI_API_KEY) return null;
  if (!_client) _client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  return _client;
};

/**
 * @implements {LLMProvider}
 */
export const geminiProvider = {
  name: 'gemini',

  isAvailable() {
    return Boolean(env.GEMINI_API_KEY);
  },

  /**
   * @param {string} prompt
   * @param {{ model?: string, temperature?: number, maxTokens?: number }} opts
   * @returns {Promise<{ text: string, usage: { inputTokens: number, outputTokens: number } }>}
   */
  async generate(prompt, opts = {}) {
    const client = getClient();
    if (!client) throw new Error('Gemini API key not configured');

    const model = client.getGenerativeModel({
      model: opts.model || 'gemini-2.5-flash',
      generationConfig: {
        temperature:     opts.temperature ?? 0.3,
        maxOutputTokens: opts.maxTokens   ?? 4096,
      },
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    const usage = response.usageMetadata || {};
    logger.debug({ provider: 'gemini', inputTokens: usage.promptTokenCount, outputTokens: usage.candidatesTokenCount }, 'Gemini response');

    return {
      text,
      usage: {
        inputTokens:  usage.promptTokenCount       || 0,
        outputTokens: usage.candidatesTokenCount   || 0,
      },
    };
  },
};
