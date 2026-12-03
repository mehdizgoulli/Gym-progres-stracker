import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

async function createFood(page: Page, name: string, values: [string, string, string, string]) {
  const panel = page.getByRole('region', { name: 'Add food' });
  await panel.getByLabel('Search foods').fill(name);
  await panel.getByRole('button', { name: 'Create a food' }).click();
  await panel.getByLabel(/^Calories/).fill(values[0]);
  await panel.getByLabel('Protein (g)').fill(values[1]);
  await panel.getByLabel('Carbs (g)').fill(values[2]);
  await panel.getByLabel('Fat (g)').fill(values[3]);
  await panel.getByRole('button', { name: 'Create food' }).click();
}

// Only custom foods: the tests must never call Open Food Facts.
test('log a full day of meals with custom, recent and saved foods', async ({ page }) => {
  await logInAsNewUser(page);
  await page.goto('/nutrition');
  const panel = page.getByRole('region', { name: 'Add food' });
  const total = page.getByRole('region', { name: 'Day total' });
  const portion = panel.getByLabel('Portion in grams');
  await expect(total.getByRole('link', { name: 'Calculate my targets' })).toBeVisible();

  await page.getByRole('button', { name: 'Add food to breakfast' }).click();
  await createFood(page, 'E2E oats', ['370', '13', '59', '7']);
  await portion.fill('100');
  await portion.press('Enter');
  await expect(total).toContainText('370');
  await createFood(page, 'E2E milk', ['50', '3,5', '5', '1,5']);
  await portion.fill('200');
  await portion.press('Enter');

  const breakfast = page.getByRole('region', { name: 'Breakfast' });
  await expect(breakfast.getByRole('listitem')).toHaveCount(2);
  await expect(total).toContainText('470');

  // A recent food comes with the portion used last.
  await page.getByRole('button', { name: 'Add food to lunch' }).click();
  await panel
    .getByRole('list', { name: 'Recent' })
    .getByRole('button', { name: /E2E milk/ })
    .click();
  await expect(portion).toHaveValue('200');
  await panel.getByRole('button', { name: 'Add to lunch' }).click();
  await expect(total).toContainText('570');

  await breakfast.getByRole('button', { name: 'Save breakfast as a meal' }).click();
  await breakfast.getByLabel('Name of the meal').fill('Usual');
  await breakfast.getByRole('button', { name: 'Save meal' }).click();
  await panel.getByLabel('Meal').selectOption({ label: 'Dinner' });
  await panel.getByRole('button', { name: 'Add Usual to dinner' }).click();
  await expect(page.getByRole('region', { name: 'Dinner' }).getByRole('listitem')).toHaveCount(2);
  await expect(total).toContainText('1,040');

  const grams = breakfast.getByLabel('Grams of E2E oats');
  await grams.fill('50');
  await grams.press('Enter');
  await expect(total).toContainText('855');
  await page.getByRole('button', { name: 'Remove E2E milk' }).first().click();
  await expect(total).toContainText('755');

  // Another day is empty, and today is still there afterwards.
  await page.getByRole('button', { name: 'Previous day' }).click();
  await expect(breakfast.getByRole('listitem')).toHaveCount(0);
  await page.reload();
  await expect(total).toContainText('755');
});
