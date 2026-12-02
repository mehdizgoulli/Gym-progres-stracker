import { createApiClient } from '@/lib/api/api-client';

import { SessionManager } from './session-manager';
import type { ExclusiveRunner } from './session-manager';

const LOCK_NAME = 'gym-tracker-session';

const withBrowserLock: ExclusiveRunner = (task) => navigator.locks.request(LOCK_NAME, task);

/** For login, registration and session calls, where a 401 is an answer and not an expired token. */
export const publicApiClient = createApiClient();

/** One per browser tab. Never populated on the server: only effects and event handlers use it. */
export const sessionManager = new SessionManager(publicApiClient, withBrowserLock);

/** For everything else: sends the access token and renews it when it has expired. */
export const apiClient = createApiClient(sessionManager);
