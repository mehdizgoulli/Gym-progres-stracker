// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { ApiError } from '@/lib/api/api-error';
import { sessionManager } from '@/lib/auth/session';

import { changePassword, login, register } from '../api';

import { LoginForm } from './login-form';
import { RegisterForm } from './register-form';
import { ChangePasswordForm } from './security-settings';

vi.mock('../api');

const session = { accessToken: 't', expiresInSeconds: 900, user: { id: 'u' } } as Awaited<
  ReturnType<typeof login>
>;

describe('auth forms', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionManager.end();
  });
  afterEach(cleanup);

  it('logs in with normalized input', async () => {
    vi.mocked(login).mockResolvedValue(session);
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Email'), 'Sam@Example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'my password{Enter}');

    expect(login).toHaveBeenCalledWith({ email: 'sam@example.com', password: 'my password' });
    expect(sessionManager.getState().status).toBe('authenticated');
  });

  it('shows the API message when login fails and stays logged out', async () => {
    vi.mocked(login).mockRejectedValue(
      new ApiError({
        type: 'about:blank',
        title: 'Unauthorized',
        status: 401,
        detail: 'Invalid email or password',
      }),
    );
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'nope{Enter}');

    expect((await screen.findByRole('alert')).textContent).toBe('Invalid email or password');
    expect(sessionManager.getState().status).toBe('anonymous');
  });

  it('validates before calling the API', async () => {
    render(<RegisterForm />);
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(register).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe('true');
  });

  it('shows an invite error from the API on its field and sends the browser timezone', async () => {
    const errors = [{ path: 'inviteCode', message: 'This invite code is invalid' }];
    vi.mocked(register).mockRejectedValue(
      new ApiError({ type: 'about:blank', title: 'Validation Failed', status: 400, errors }),
    );
    render(<RegisterForm />);
    await userEvent.type(screen.getByLabelText('Invite code'), 'bad');
    await userEvent.type(screen.getByLabelText('Display name'), 'Sam');
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse battery{Enter}');

    await screen.findByText('This invite code is invalid');
    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    );
  });

  it('confirms a password change, clears the fields and keeps the new session', async () => {
    vi.mocked(changePassword).mockResolvedValue(session);
    render(
      <>
        <ChangePasswordForm />
        <Toaster />
      </>,
    );
    const current = screen.getByLabelText<HTMLInputElement>('Current password');
    await userEvent.type(current, 'old password');
    await userEvent.type(screen.getByLabelText('New password'), 'a brand new passphrase{Enter}');

    await screen.findByText('Password changed');
    expect(current.value).toBe('');
    expect(sessionManager.getAccessToken()).toBe('t');
  });
});
