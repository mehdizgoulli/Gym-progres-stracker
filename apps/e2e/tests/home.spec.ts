import { expect, test } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

test('the home page says what to do today, and follows what was done', async ({ page }) => {
  await logInAsNewUser(page);
  await page.goto('/workouts/templates/new');
  await page.getByLabel('Template name').fill('Push day');
  await page.getByLabel('Search exercises').fill('Barbell bench press');
  await page.getByRole('button', { name: 'Add Barbell bench press', exact: true }).click();
  await page.getByRole('button', { name: 'Save template' }).click();
  await expect(page.getByRole('list', { name: 'Templates' })).toContainText('Push day');

  await page.getByRole('link', { name: 'Home' }).click();
  const workout = page.getByRole('region', { name: 'Today’s workout' });
  await expect(workout).toContainText('Up next, for the first time');
  const ranking = page.getByRole('region', { name: 'You and your friends' });
  await expect(ranking.getByRole('listitem')).toHaveText(/You\s*0 workouts/);

  await workout.getByRole('link', { name: 'Start workout' }).click();
  await page.getByLabel('kg, Set 1').fill('80');
  await page.getByLabel('Reps, Set 1').fill('5');
  await page.getByRole('button', { name: 'Set 1 done' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByRole('link', { name: 'Edit' })).toBeVisible();

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(workout).toContainText('Done for today');
  await expect(ranking.getByRole('listitem')).toHaveText(/You\s*1 workout$/);

  const weight = page.getByRole('region', { name: 'Body weight', exact: true });
  await weight.getByRole('button', { name: 'Log weight' }).click();
  await page.keyboard.type('78,4');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Body weight saved')).toBeVisible();
  await expect(weight).toContainText('78.4 kg');
  await expect(weight).toContainText('Logged today');
});
