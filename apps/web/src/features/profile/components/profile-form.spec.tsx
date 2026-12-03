// @vitest-environment jsdom
import type { UserProfile } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';

import { updateProfile } from '../api';

import { ProfileForm } from './profile-form';

vi.mock('../api');

const user: UserProfile = {
  id: '01936f0e-8c2b-7a3e-9c4d-5e6f7a8b9c0d',
  email: 'sam@example.com',
  displayName: 'Sam',
  sex: null,
  birthDate: null,
  heightCm: 168.5,
  timezone: 'Africa/Tunis',
  unitSystem: 'METRIC',
  activityLevel: null,
  goal: null,
};
function renderForm(profile: UserProfile) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfileForm user={profile} />
      <Toaster />
    </QueryClientProvider>,
  );
}
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save profile' }));

describe('ProfileForm', () => {
  beforeEach(() => {
    vi.mocked(updateProfile).mockReset().mockResolvedValue(user);
  });
  afterEach(cleanup);

  it('does not alter the stored height when only the unit changes', async () => {
    renderForm(user);
    await userEvent.selectOptions(screen.getByLabelText('Units'), 'IMPERIAL');
    expect(screen.getByLabelText<HTMLInputElement>('Height (in)').value).toBe('66.3');

    await save();
    expect(vi.mocked(updateProfile).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ heightCm: 168.5, unitSystem: 'IMPERIAL' }),
    );
  });

  it('converts typed inches, accepts a decimal comma, and sends blanks as null', async () => {
    renderForm({ ...user, unitSystem: 'IMPERIAL' });
    const height = screen.getByLabelText('Height (in)');
    await userEvent.clear(height);
    await userEvent.type(height, '70,5');
    await save();
    expect(vi.mocked(updateProfile).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ heightCm: 179.1, sex: null, birthDate: null }),
    );
    await screen.findByText('Profile saved');
  });

  it.each(['abc', '999', '12'])('rejects height %j', async (text) => {
    renderForm(user);
    const height = screen.getByLabelText('Height (cm)');
    await userEvent.clear(height);
    await userEvent.type(height, text);
    await save();
    await screen.findByText(/Enter a height between/);
    expect(updateProfile).not.toHaveBeenCalled();
  });
});
