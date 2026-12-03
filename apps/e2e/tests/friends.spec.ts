import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { logInAsNewUser } from '../support/user.js';

async function logWorkout(page: Page): Promise<void> {
  await page.goto('/workouts/sessions/new');
  await page.getByLabel('Workout name').fill('Push day');
  await page.getByLabel('Search exercises').fill('Barbell bench press');
  await page.getByRole('button', { name: 'Add Barbell bench press', exact: true }).click();
  await page.getByLabel('Weight in kg, Barbell bench press set 1').fill('80');
  await page.getByLabel('Reps, Barbell bench press set 1').fill('5');
  await page.getByLabel('Notes').fill('My private note');
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByText('My private note')).toBeVisible();
}

test('become friends, share workouts, look at them, and stop sharing', async ({
  page,
  browser,
}) => {
  const otherContext = await browser.newContext();
  const friendPage = await otherContext.newPage();
  const owner = await logInAsNewUser(page, 'Owner');
  const friend = await logInAsNewUser(friendPage, 'Viewer');
  await logWorkout(page);

  await page.getByRole('link', { name: 'Friends' }).click();
  const addFriend = page.getByRole('form', { name: 'Add a friend' });
  await addFriend.getByLabel('Their email address').fill(friend.email);
  await addFriend.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByRole('region', { name: 'Waiting for an answer' })).toContainText(
    friend.email,
  );

  await friendPage.goto('/');
  await friendPage.getByRole('button', { name: 'Notifications, 1 new' }).click();
  await friendPage.getByRole('button', { name: `Accept ${owner.displayName}` }).click();
  await expect(friendPage.getByText('You and Owner are now friends')).toBeVisible();
  await friendPage.goto('/friends');
  const friends = friendPage.getByRole('region', { name: 'My friends', exact: true });
  await expect(friends).toContainText('Shares nothing with you');
  await friends.getByRole('link', { name: owner.displayName }).click();
  await expect(friendPage.getByText('Owner shares nothing with you yet.')).toBeVisible();

  const workouts = page.getByRole('region', { name: 'What my friends see' }).getByLabel('Workouts');
  await workouts.click();
  await expect(workouts).toBeChecked();

  await friendPage.reload();
  const history = friendPage.getByRole('list', { name: 'Workout history' });
  await history.getByRole('link', { name: /Push day/ }).click();
  await expect(friendPage.getByText('80 kg × 5')).toBeVisible();
  await expect(friendPage.getByText('My private note')).toBeHidden();
  await expect(friendPage.getByRole('link', { name: 'Edit' })).toBeHidden();
  await expect(friendPage.getByRole('button', { name: 'Delete' })).toBeHidden();

  await workouts.click();
  await expect(workouts).not.toBeChecked();
  await friendPage.reload();
  await expect(friendPage.getByText(/This workout does not exist/)).toBeVisible();

  await otherContext.close();
});
