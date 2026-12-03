// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { sessionManager } from '@/lib/auth/session';
import { useSession } from '@/lib/auth/use-session';

import { UserMenu } from './user-menu';

vi.mock('@/lib/auth/use-session');

async function openMenu() {
  await userEvent.click(screen.getByRole('button', { name: 'Account of Sam' }));
}

describe('UserMenu', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(useSession).mockReturnValue({
      status: 'authenticated',
      user: { displayName: 'Sam' },
    } as ReturnType<typeof useSession>);
    document.documentElement.dataset.theme = 'light';
    render(
      <QueryClientProvider client={new QueryClient()}>
        <UserMenu />
        <Toaster />
      </QueryClientProvider>,
    );
  });
  afterEach(cleanup);

  it('switches the theme at once and remembers it', async () => {
    await openMenu();
    const light = screen.getByRole('menuitemradio', { name: 'Light' });
    expect(light.getAttribute('aria-checked')).toBe('true');
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.cookie).toContain('theme=dark');
    expect(light.getAttribute('aria-checked')).toBe('false');
  });

  it('logs out, and says so when that fails', async () => {
    const logout = vi.spyOn(sessionManager, 'logout').mockRejectedValueOnce(new Error('offline'));
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));
    await screen.findByText('Could not log out, try again');
    expect(logout).toHaveBeenCalledOnce();
  });
});
