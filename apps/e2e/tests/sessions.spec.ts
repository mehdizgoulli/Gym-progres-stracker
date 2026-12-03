import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

async function createTemplate(page: Page): Promise<void> {
  await page.goto('/workouts/templates/new');
  await page.getByLabel('Template name').fill('Push day');
  for (const name of ['Barbell bench press', 'Triceps pushdown']) {
    await page.getByLabel('Search exercises').fill(name);
    await page.getByRole('button', { name: `Add ${name}`, exact: true }).click();
    await page.getByLabel(new RegExp(`^Sets for ${name}`)).fill('2');
  }
  await page.getByRole('button', { name: 'Save template' }).click();
  await expect(page.getByRole('list', { name: 'Templates' })).toBeVisible();
}

/** Opens the template, fills the grid and saves, with the keyboard only. */
async function logWithKeyboard(page: Page, benchKg: string): Promise<void> {
  await page.getByRole('link', { name: 'Log Push day' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Log a workout' })).toBeVisible();

  const { keyboard } = page;
  await page.getByLabel('Weight in kg, Barbell bench press set 1').focus();
  await keyboard.type('40');
  await keyboard.press('Alt+KeyW');
  await keyboard.press('Tab');
  await keyboard.type('10');
  await keyboard.press('Enter');
  await keyboard.type(benchKg);
  await keyboard.press('Tab');
  await keyboard.type('5');
  // One more than the template planned.
  await keyboard.press('Enter');
  await expect(page.getByLabel('Weight in kg, Barbell bench press set 3')).toBeFocused();
  await keyboard.type(benchKg);
  await keyboard.press('Tab');
  await keyboard.type('4');

  await page.getByRole('button', { name: 'Save workout' }).focus();
  await keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Push day' })).toBeVisible();
}

test('log a session from a template with the keyboard, beat it, and correct it', async ({
  page,
}) => {
  await logInAsNewUser(page);
  await createTemplate(page);

  await logWithKeyboard(page, '80');
  await expect(page.getByText(/new record/)).toBeHidden();
  // The exercise without any set was skipped, so it is not part of the session.
  await expect(page.getByRole('heading', { name: 'Triceps pushdown' })).toBeHidden();

  await page.getByRole('link', { name: 'Workouts' }).click();
  await page.getByRole('link', { name: 'Log Push day' }).click();
  const secondSet = page.getByLabel('Weight in kg, Barbell bench press set 2');
  await expect(secondSet).toHaveAttribute('placeholder', '80');
  await page.getByRole('link', { name: 'Cancel' }).click();

  await logWithKeyboard(page, '82,5');
  await expect(page.getByText(/4 new records/)).toBeVisible();
  await expect(page.getByText('Heaviest for 5 reps: 82.5 kg (was 80 kg)')).toBeVisible();

  // Correcting the entry removes the records it no longer deserves.
  await page.getByRole('link', { name: 'Edit' }).click();
  await secondSet.fill('80');
  await page.getByLabel('Weight in kg, Barbell bench press set 3').fill('80');
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByRole('heading', { name: 'Push day' })).toBeVisible();
  await expect(page.getByText(/new record/)).toBeHidden();

  await page.getByRole('link', { name: 'Workouts' }).click();
  const history = page.getByRole('list', { name: 'Workout history' }).getByRole('listitem');
  await expect(history).toHaveCount(2);
  await expect(history.first()).toContainText('1 exercise · 3 sets · 720 kg');
});

test('leaving the grid with unsaved sets asks first', async ({ page }) => {
  await logInAsNewUser(page);
  await createTemplate(page);
  await page.getByRole('link', { name: 'Log Push day' }).click();
  const weight = page.getByLabel('Weight in kg, Barbell bench press set 1');
  await weight.fill('80');

  await page.getByRole('link', { name: 'Dashboard' }).click();
  await page.getByRole('button', { name: 'Stay here' }).click();
  await expect(weight).toHaveValue('80');

  await page.getByRole('link', { name: 'Dashboard' }).click();
  await page.getByRole('button', { name: 'Leave' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});
