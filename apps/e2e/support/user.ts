import { randomUUID } from 'node:crypto';

import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

import { createInviteCode } from './invite.js';

/** The API allows 10 registrations a minute per IP, which the whole suite shares. */
const RATE_LIMIT_WINDOW_MS = 65_000;
const RETRY_MS = 5000;

export interface TestUser {
  email: string;
  displayName: string;
}

/** Registers through the API; the refresh cookie logs the page in on its next navigation. */
export async function logInAsNewUser(page: Page, displayName = 'Sam'): Promise<TestUser> {
  const email = `e2e-${randomUUID()}@example.com`;
  const inviteCode = createInviteCode();
  await expect
    .poll(
      async () => {
        const response = await page.request.post('/api/v1/auth/register', {
          data: { inviteCode, email, displayName, password: 'correct horse battery' },
        });
        return response.status();
      },
      { timeout: RATE_LIMIT_WINDOW_MS, intervals: [RETRY_MS] },
    )
    .toBe(201);
  return { email, displayName };
}
