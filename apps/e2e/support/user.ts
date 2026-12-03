import { randomUUID } from 'node:crypto';

import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

import { createInviteCode } from './invite.js';

/** Registers through the API; the refresh cookie logs the page in on its next navigation. */
export async function logInAsNewUser(page: Page): Promise<void> {
  const response = await page.request.post('/api/v1/auth/register', {
    data: {
      inviteCode: createInviteCode(),
      email: `e2e-${randomUUID()}@example.com`,
      displayName: 'Sam',
      password: 'correct horse battery',
    },
  });
  expect(response.status()).toBe(201);
}
