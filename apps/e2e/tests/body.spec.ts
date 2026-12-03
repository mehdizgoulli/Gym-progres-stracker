import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

const DAY_MS = 24 * 60 * 60 * 1000;

async function logMeasurements(page: Page, daysAgo: number, weight: string, waist: string) {
  const date = new Date(Date.now() - daysAgo * DAY_MS).toISOString().slice(0, 10);
  const form = page.getByRole('form', { name: 'Log measurements' });
  await form.getByLabel('Date').fill(date);
  await form.getByLabel('Body weight').fill(weight);
  await form.getByLabel('Waist').fill(waist);
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/^Saved for/).first()).toBeVisible();
  await expect(form.getByLabel('Body weight')).toHaveValue('');
}

test('log weight and waist, see the trends, correct a value and delete one', async ({ page }) => {
  await logInAsNewUser(page);
  await page.goto('/body');
  await expect(page.getByText(/Log a value to start your curve/)).toBeVisible();

  await page.getByText('Body measurements').click();
  await logMeasurements(page, 14, '82', '90');
  await logMeasurements(page, 1, '81', '89,5');
  await logMeasurements(page, 0, '80', '89');

  const weight = page.getByRole('region', { name: 'Body weight', exact: true });
  await expect(weight).toContainText('80.5 kg on average in the week to');
  await expect(weight).toContainText('down 1.5 kg');
  await expect(weight.getByText('7-day average')).toBeVisible();

  // Saving the same day again corrects it.
  await logMeasurements(page, 0, '79', '89');
  await expect(weight).toContainText('80 kg on average');
  const history = page.getByRole('region', { name: 'Logged values' });
  await expect(history.getByRole('listitem')).toHaveCount(3);

  // Deleting can be undone.
  await history.getByRole('button', { name: /^Delete 79 kg/ }).click();
  await expect(history.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(history.getByRole('listitem')).toHaveCount(3);
  await history.getByRole('button', { name: /^Delete 79 kg/ }).click();
  await expect(history.getByRole('listitem')).toHaveCount(2);

  await page.getByLabel('Measurement', { exact: true }).selectOption({ label: 'Waist' });
  await expect(page.getByRole('region', { name: 'Waist', exact: true })).toContainText(
    'down 0.8 cm',
  );
});
