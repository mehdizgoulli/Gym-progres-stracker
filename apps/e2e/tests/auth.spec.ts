import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { createInviteCode } from '../support/invite.js';

test('register, stay logged in across reloads and tabs, edit the profile, log out, log in', async ({
  page,
  context,
}) => {
  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'correct horse battery';
  const dashboard = page.getByRole('heading', { name: 'Dashboard' });

  await page.goto('/register');
  await page.getByLabel('Invite code').fill(createInviteCode());
  await page.getByLabel('Display name').fill('Sam');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(dashboard).toBeVisible();
  // A new account has nothing to chart yet.
  await expect(page.getByRole('main').getByRole('link', { name: 'Log a workout' })).toBeVisible();

  // The access token only lives in memory, so a reload proves the silent refresh works.
  await page.reload();
  await expect(dashboard).toBeVisible();
  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(stored).toBe('[{},{}]');

  // Two tabs refreshing at the same moment must not look like token theft.
  const otherTab = await context.newPage();
  await Promise.all([page.reload(), otherTab.goto('/')]);
  await expect(dashboard).toBeVisible();
  await expect(otherTab.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await otherTab.close();

  const account = page.getByRole('button', { name: 'Account of Sam' });
  await account.click();
  await page.getByRole('menuitem', { name: 'Profile' }).click();
  await page.getByLabel('Birth date').fill('1995-03-31');
  await page.getByLabel('Height (cm)').fill('168,5');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Height (cm)')).toHaveValue('168.5');
  await expect(page.getByLabel('Birth date')).toHaveValue('1995-03-31');

  // The server renders the chosen theme, so it is there before any script runs.
  await account.click();
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await account.click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(dashboard).toBeVisible();
});
