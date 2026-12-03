// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sessionManager } from '@/lib/auth/session';
import type { SessionState } from '@/lib/auth/session-manager';

import { SessionGate } from './session-gate';

const replace = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ replace }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const authenticated = { status: 'authenticated', user: { id: 'u' } } as SessionState;

function renderGate(state: SessionState, allow: 'authenticated' | 'anonymous') {
  vi.spyOn(sessionManager, 'getState').mockReturnValue(state);
  const refresh = vi.spyOn(sessionManager, 'refreshAccessToken').mockResolvedValue(null);
  act(() => {
    render(<SessionGate allow={allow}>Secret page</SessionGate>);
  });
  return refresh;
}

describe('SessionGate', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replace.mockReset();
  });
  afterEach(cleanup);

  it('shows the page to the allowed audience', () => {
    renderGate(authenticated, 'authenticated');
    expect(screen.getByText('Secret page')).toBeDefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: 'anonymous' }, 'authenticated', '/login'],
    [authenticated, 'anonymous', '/'],
  ] as const)('redirects %j away from %s pages', (state, allow, target) => {
    renderGate(state, allow);
    expect(screen.queryByText('Secret page')).toBeNull();
    expect(replace).toHaveBeenCalledWith(target);
  });

  it('restores the session first, without showing the page or redirecting', () => {
    const refresh = renderGate({ status: 'loading' }, 'authenticated');
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByText('Secret page')).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it('offers a retry instead of the login page when the API is unreachable', async () => {
    const refresh = renderGate({ status: 'unavailable' }, 'authenticated');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
  });
});
