import { expect, test } from '@playwright/test';

test('responses carry a strict Content-Security-Policy', async ({ page }) => {
  const response = await page.goto('/login');
  const csp = response?.headers()['content-security-policy'] ?? '';

  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
});

test('anonymous visitors are sent to the login page', async ({ page }) => {
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
});
