/**
 * Loads demo-mode LLM fixtures into the gateway's fixture registry.
 * Called once at server startup when DEMO_MODE=true.
 */
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { registerDemoFixture } from './gateway.js';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_PATH = path.join(__dirname, '../../data/demo-fixtures/llm-fixtures.json');

export const loadDemoFixtures = () => {
  try {
    const raw      = readFileSync(FIXTURES_PATH, 'utf-8');
    const fixtures = JSON.parse(raw);
    let count = 0;
    for (const [name, fixture] of Object.entries(fixtures)) {
      registerDemoFixture(name, fixture);
      count++;
    }
    logger.info({ count }, 'Demo fixtures loaded');
  } catch (err) {
    logger.warn({ err: err.message }, 'Could not load demo fixtures — Demo Mode will use empty responses');
  }
};
