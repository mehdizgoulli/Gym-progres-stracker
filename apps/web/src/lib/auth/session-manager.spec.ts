import type { AuthSession } from '@gym/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/api-error';

import { SessionManager } from './session-manager';

const session = { accessToken: 'token-1', user: { id: 'user-1' } } as AuthSession;
const apiError = (status: number) => new ApiError({ type: 'about:blank', title: 'x', status });

describe('SessionManager', () => {
  const request = vi.fn();
  let manager: SessionManager;

  beforeEach(() => {
    request.mockReset();
    manager = new SessionManager({ request }, (task) => task());
  });

  it('restores the session from the refresh cookie and notifies subscribers', async () => {
    const listener = vi.fn();
    manager.subscribe(listener);
    request.mockResolvedValue(session);

    await expect(manager.refreshAccessToken()).resolves.toBe('token-1');
    expect(manager.getState()).toEqual({ status: 'authenticated', user: session.user });
    expect(listener).toHaveBeenCalled();
  });

  it('shares one refresh between concurrent callers, then allows another', async () => {
    request.mockResolvedValue(session);
    await Promise.all([manager.refreshAccessToken(), manager.refreshAccessToken()]);
    expect(request).toHaveBeenCalledOnce();

    await manager.refreshAccessToken();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('ends the session when the API rejects the refresh token', async () => {
    manager.start(session);
    request.mockRejectedValue(apiError(401));

    await expect(manager.refreshAccessToken()).resolves.toBeNull();
    expect(manager.getState()).toEqual({ status: 'anonymous' });
    expect(manager.getAccessToken()).toBeNull();
  });

  it.each([new TypeError('Failed to fetch'), apiError(503), apiError(429)])(
    'does not log the user out on %s',
    async (error) => {
      request.mockRejectedValue(error);
      await manager.refreshAccessToken();
      expect(manager.getState()).toEqual({ status: 'unavailable' });

      manager.start(session);
      await manager.refreshAccessToken();
      expect(manager.getState().status).toBe('authenticated');
    },
  );

  it('logs out', async () => {
    manager.start(session);
    await manager.logout();
    expect(manager.getState()).toEqual({ status: 'anonymous' });
  });

  it('stays logged in when logging out failed', async () => {
    manager.start(session);
    request.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(manager.logout()).rejects.toThrow();
    expect(manager.getState().status).toBe('authenticated');
  });
});
