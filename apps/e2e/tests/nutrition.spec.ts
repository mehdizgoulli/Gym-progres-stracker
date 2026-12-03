import { expect, test } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

test('set a goal, get targets, and see them follow body weight and goal', async ({ page }) => {
  await logInAsNewUser(page);
  await page.goto('/nutrition/targets');

  const form = page.getByRole('form', { name: 'Your goal' });
  await form.getByLabel('Goal', { exact: true }).selectOption({ label: 'Keep my weight' });
  await form.getByLabel('Activity').selectOption({ label: 'Exercise 3 to 5 days a week' });
  await form.getByLabel('Sex').selectOption({ label: 'Male' });
  // Turned 30 on 1 January, so the expected numbers hold all year.
  await form.getByLabel('Birth date').fill(`${new Date().getUTCFullYear() - 30}-01-01`);
  await form.getByLabel('Height (cm)').fill('180');
  await form.getByLabel('Body weight today (kg)').fill('80');
  await form.getByRole('button', { name: 'Calculate my targets' }).click();

  const targets = page.getByRole('region', { name: 'Daily targets' });
  await expect(targets.getByText('2,759 kcal', { exact: true })).toBeVisible();
  await expect(targets).toContainText('144 g');

  await form.getByLabel('Goal', { exact: true }).selectOption({ label: 'Lose weight' });
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(targets.getByText('2,207 kcal', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Body' }).click();
  const measurements = page.getByRole('form', { name: 'Log measurements' });
  await measurements.getByLabel('Body weight').fill('78');
  await measurements.getByRole('button', { name: 'Save' }).click();
  await expect(measurements.getByRole('status')).toContainText('Saved for');

  // (10 × 78 + 6.25 × 180 − 5 × 30 + 5) × 1.55 × 0.8
  await page.getByRole('link', { name: 'Nutrition' }).click();
  await expect(page.getByRole('region', { name: 'Day total' })).toContainText('of 2,182 kcal');
  await page.getByRole('link', { name: 'My targets' }).click();
  await expect(targets.getByText('2,182 kcal', { exact: true })).toBeVisible();
});
