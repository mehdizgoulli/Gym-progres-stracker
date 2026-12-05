import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function createTemplate(page: Page): Promise<void> {
  await page.goto('/workouts/templates/new');
  await page.getByLabel('Template name').fill('Push day');
  await page.getByLabel('Search exercises').fill('Barbell bench press');
  await page.getByRole('button', { name: 'Add Barbell bench press', exact: true }).click();
  await page.getByLabel(/^Sets for Barbell bench press/).fill('2');
  await page.getByLabel(/^Reps for Barbell bench press/).fill('5');
  await page.getByRole('button', { name: 'Save template' }).click();
}

async function train(page: Page, weights: [string, string]): Promise<void> {
  await page.getByRole('link', { name: 'Start Push day' }).click();
  for (const [index, weight] of weights.entries()) {
    const set = `Set ${index + 1}`;
    await page.getByLabel(`kg, ${set}`).fill(weight);
    await page.getByLabel(`Reps, ${set}`).fill('5');
    await page.getByRole('button', { name: `${set} done` }).click();
  }
}

test('train live on a phone: plates, rest, a record, a reload, and saving', async ({ page }) => {
  await logInAsNewUser(page);
  await createTemplate(page);
  await train(page, ['80', '80']);
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('link', { name: 'Edit' })).toBeVisible();

  // The next time starts with last time's sets and says what to beat.
  await page.getByRole('link', { name: 'Workouts' }).click();
  await page.getByRole('link', { name: 'Start Push day' }).click();
  await expect(page.getByText('To beat: 80 kg × 5')).toBeVisible();
  await expect(page.getByText('Each side: 25 + 5 kg')).toBeVisible();
  await expect(page.getByLabel('kg, Set 1')).toHaveValue('80');
  await page.getByRole('button', { name: 'Set 1 done' }).click();
  await expect(page.getByRole('timer')).toBeVisible();

  // A locked phone or a closed tab loses nothing.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Set 1 done' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Skip rest' }).click();
  await expect(page.getByRole('timer')).toBeHidden();

  await page.getByLabel('kg, Set 2').fill('85');
  await page.getByRole('button', { name: 'Set 2 done' }).click();
  const record = page.getByRole('dialog', { name: 'New record!' });
  await expect(record).toContainText('Best estimated 1RM: 99.2 kg, was 93.3 kg');
  await record.getByRole('button', { name: 'Keep going' }).click();

  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText(/new records/)).toBeVisible();
  await expect(page.getByText('Workout saved')).toBeVisible();
});
