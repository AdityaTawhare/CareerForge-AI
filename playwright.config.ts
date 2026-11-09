import { defineConfig, devices } from '@playwright/test';

/**
 * Phase 18 — Playwright E2E Configuration
 *
 * To run these tests:
 *   1. npm install -D @playwright/test
 *   2. npx playwright install
 *   3. Start the dev servers (client on :5173, server on :5000)
 *   4. npx playwright test
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Uncomment to auto-start dev servers before testing:
  // webServer: {
  //   command: 'npm run dev',
  //   url: 'http://localhost:5173',
  //   reuseExistingServer: !process.env.CI,
  // },
});

