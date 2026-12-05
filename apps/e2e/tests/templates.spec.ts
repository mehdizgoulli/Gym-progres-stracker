import { expect, test } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

test('create a "Push day" template, reorder it with keyboard and mouse, edit and delete it', async ({
  page,
}) => {
  await logInAsNewUser(page);
  await page.goto('/workouts');
  await page.getByRole('link', { name: 'New template' }).click();
  await page.getByLabel('Template name').fill('Push day');

  const search = page.getByLabel('Search exercises');
  for (const name of ['Barbell bench press', 'Triceps pushdown']) {
    await search.fill(name);
    await page.getByRole('button', { name: `Add ${name}`, exact: true }).click();
  }
  await search.fill('Landmine press');
  await expect(page.getByText('No exercise matches your search.')).toBeVisible();
  await page.getByRole('button', { name: 'Create a custom exercise' }).click();
  await page.getByLabel('Main muscle').selectOption({ label: 'Shoulders' });
  await page.getByRole('button', { name: 'Create and add' }).click();

  const rows = page.getByRole('list', { name: 'Exercises in this template' }).getByRole('listitem');
  await expect(rows).toContainText(['Barbell bench press', 'Triceps pushdown', 'Landmine press']);
  await page.getByLabel(/^Sets for Barbell bench press/).fill('5');
  await page.getByLabel(/^Reps for Barbell bench press/).fill('5');

  // Keyboard: pick up, move up one place, drop.
  const announcement = page.getByRole('status').filter({ hasText: 'Landmine press' });
  const handle = page.getByRole('button', { name: 'Move Landmine press', exact: true });
  // In the middle of the screen, so picking it up does not scroll the page under the next key.
  // Typed by hand: the tests are compiled without the DOM library.
  await handle.evaluate((element: { scrollIntoView: (options: object) => void }) => {
    element.scrollIntoView({ block: 'center' });
  });
  await handle.focus();
  await page.keyboard.press('Space');
  await expect(announcement).toContainText('is over position 3 of 3');
  await page.keyboard.press('ArrowUp');
  await expect(announcement).toContainText('is over position 2 of 3');
  await page.keyboard.press('Space');
  await expect(rows).toContainText(['Barbell bench press', 'Landmine press', 'Triceps pushdown']);

  // Mouse: drag the last exercise to the top.
  await page
    .getByRole('button', { name: 'Move Triceps pushdown', exact: true })
    .dragTo(page.getByRole('button', { name: 'Move Barbell bench press', exact: true }), {
      steps: 10,
    });
  await expect(rows).toContainText(['Triceps pushdown', 'Barbell bench press', 'Landmine press']);

  await page.getByRole('button', { name: 'Save template' }).click();
  await expect(page.getByRole('list', { name: 'Templates' })).toContainText('3 exercises');

  // Everything, including order and targets, must come back from the server.
  await page.reload();
  await page.getByRole('link', { name: 'Push day', exact: true }).click();
  await expect(rows).toContainText(['Triceps pushdown', 'Barbell bench press', 'Landmine press']);
  await expect(page.getByLabel(/^Sets for Barbell bench press/)).toHaveValue('5');

  await page.getByRole('button', { name: 'Remove Triceps pushdown' }).click();
  await page.getByRole('button', { name: 'Save template' }).click();
  await expect(page.getByRole('list', { name: 'Templates' })).toContainText('2 exercises');

  await page.getByRole('button', { name: 'Delete Push day' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText(/No templates yet/)).toBeVisible();
});
