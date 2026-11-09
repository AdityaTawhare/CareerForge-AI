import { test, expect } from '@playwright/test';

/**
 * Phase 18 — E2E Happy Path Smoke Tests
 *
 * Prerequisites:
 *   - npm install -D @playwright/test && npx playwright install
 *   - Client running on http://localhost:5173
 *   - Server running on http://localhost:5000
 */

test.describe('Landing Page', () => {
  test('should display CareerForge AI title', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/CareerForge/i);
  });

  test('should show sign in / get started button', async ({ page }) => {
    await page.goto('/');
    // At least one CTA button should be visible
    const cta = page.getByRole('link', { name: /get started|sign in|login/i }).first();
    await expect(cta).toBeVisible();
  });
});

test.describe('Auth Flow', () => {
  test('should navigate to login page', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in|log in|welcome/i })).toBeVisible();
  });

  test('should show validation error on empty submit', async ({ page }) => {
    await page.goto('/login');
    const submit = page.getByRole('button', { name: /sign in|login|submit/i });
    await submit.click();
    // Some form of error or required feedback should appear
    const error = page.locator('[role="alert"], .error, input:invalid').first();
    await expect(error).toBeVisible();
  });
});

test.describe('Privacy Center', () => {
  // NOTE: Requires authenticated session. Run manually with a seeded account.
  test.skip('should display consent log when logged in', async ({ page }) => {
    // await page.goto('/app/settings/privacy');
    // await expect(page.getByText('Consent Log')).toBeVisible();
  });
});

