import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

const DAY_MS = 24 * 60 * 60 * 1000;

async function logBenchPress(page: Page, weeksAgo: number, weightKg: string): Promise<void> {
  const date = new Date(Date.now() - weeksAgo * 7 * DAY_MS).toISOString().slice(0, 10);
  await page.goto('/workouts/sessions/new');
  await page.getByLabel('Date').fill(date);
  await page.getByLabel('Search exercises').fill('Barbell bench press');
  await page.getByRole('button', { name: 'Add Barbell bench press', exact: true }).click();
  await page.getByLabel('Weight in kg, Barbell bench press set 1').fill(weightKg);
  await page.getByLabel('Reps, Barbell bench press set 1').fill('10');
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByRole('link', { name: 'Edit' })).toBeVisible();
}

test('the dashboard charts strength, volume and records, and follows new workouts', async ({
  page,
}) => {
  await logInAsNewUser(page);
  await logBenchPress(page, 3, '60');
  await logBenchPress(page, 2, '66');

  // Through the menu, so the page keeps its cache and must refresh it after a save.
  await page.getByRole('link', { name: 'Dashboard' }).click();
  const strength = page.getByRole('region', { name: 'Estimated 1RM' });
  await expect(strength).toContainText('Barbell bench press: 88 kg, up 8 kg');
  await expect(strength.locator('.recharts-line-dot')).toHaveCount(2);

  const volume = page.getByRole('region', { name: 'Weekly volume' });
  await expect(volume.locator('.recharts-bar-rectangle path')).not.toHaveCount(0);
  await volume.getByLabel('Muscle').selectOption({ label: 'Back' });
  await expect(volume).toContainText('No volume in this period.');

  const records = page.getByRole('region', { name: 'Personal records' });
  await expect(records).toContainText('Heaviest for 10 reps: 66 kg (was 60 kg)');

  await page.getByRole('link', { name: 'Workouts' }).click();
  await page.getByRole('link', { name: 'Log a workout' }).click();
  await page.getByLabel('Search exercises').fill('Barbell bench press');
  await page.getByRole('button', { name: 'Add Barbell bench press', exact: true }).click();
  await page.getByLabel('Weight in kg, Barbell bench press set 1').fill('72');
  await page.getByLabel('Reps, Barbell bench press set 1').fill('10');
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByText(/new records/)).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(strength).toContainText('96 kg, up 16 kg');

  await records.getByRole('link', { name: /72 kg \(was 66 kg\)/ }).click();
  await expect(page.getByText(/new records/)).toBeVisible();
});
