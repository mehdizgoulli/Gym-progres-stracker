// @vitest-environment jsdom
import type { Friend, FriendsOverview, SharingSettings } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { ApiError } from '@/lib/api/api-error';
import { confirmAction } from '@/lib/confirm';

import * as api from '../api';

import { FriendProfile } from './friend-profile';
import { FriendsPage } from './friends-page';

vi.mock('../api');
vi.mock('@/lib/confirm');
vi.mock('@/features/progress', () => ({
  Dashboard: ({ friendId }: { friendId: string }) => <p>Charts of {friendId}</p>,
}));
vi.mock('@/features/sessions', () => ({ SessionList: () => null }));
vi.mock('./friend-nutrition', () => ({ FriendNutrition: () => <p>Food diary</p> }));
vi.mock('./friend-body', () => ({
  FriendBodyWeight: () => <p>Weight curve</p>,
  FriendMeasurements: () => <p>Measurement curves</p>,
}));

const nothing: SharingSettings = {
  workouts: false,
  bodyWeight: false,
  measurements: false,
  nutrition: false,
};
const lina: Friend = { userId: 'u1', displayName: 'Lina', sharing: { ...nothing, workouts: true } };
const overview: FriendsOverview = {
  friends: [lina],
  incoming: [{ id: 'r1', userId: 'u2', displayName: 'Omar', email: 'omar@example.com' }],
  outgoing: [{ id: 'r2', email: 'mia@example.com' }],
  blocked: [{ id: 'r3', userId: 'u4', displayName: 'Max', email: 'max@example.com' }],
};
const apiError = (status: number, extra: object = {}) =>
  new ApiError({ type: 'about:blank', title: 'x', status, ...extra });

function renderWithQueries(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.fetchFriends).mockResolvedValue(overview);
  vi.mocked(api.fetchSharing).mockResolvedValue(nothing);
  vi.mocked(api.fetchFriend).mockResolvedValue(lina);
});
afterEach(cleanup);

describe('FriendsPage', () => {
  it('answers requests and undoes one-sided decisions without further questions', async () => {
    renderWithQueries(<FriendsPage />);
    await screen.findByText('omar@example.com');
    await click('Accept Omar');
    await click('Decline Omar');
    await click('Withdraw mia@example.com');
    await click('Unblock Max');
    expect(api.acceptRequest).toHaveBeenCalledWith('r1');
    expect(vi.mocked(api.deleteRequest).mock.calls).toEqual([['r1'], ['r2']]);
    expect(api.unblock).toHaveBeenCalledWith('u4');
  });

  it('asks before removing or blocking someone', async () => {
    vi.mocked(confirmAction).mockResolvedValue(false);
    renderWithQueries(<FriendsPage />);
    await screen.findByRole('link', { name: 'Lina' });
    await click('Remove Lina');
    await click('Block Lina');
    expect(api.unfriend).not.toHaveBeenCalled();
    expect(api.block).not.toHaveBeenCalled();

    vi.mocked(confirmAction).mockResolvedValue(true);
    await click('Remove Lina');
    await click('Block Omar');
    expect(api.unfriend).toHaveBeenCalledWith('u1');
    expect(api.block).toHaveBeenCalledWith('u2');
  });

  it('shows what a friend shares', async () => {
    renderWithQueries(<FriendsPage />);
    await screen.findByText('Shares workouts');
    expect(screen.getByRole('link', { name: 'Lina' }).getAttribute('href')).toBe('/friends/u1');
  });

  it('sends a request, and explains when the address is not known', async () => {
    const errors = [{ path: 'email', message: 'Nobody here uses this email address' }];
    vi.mocked(api.sendFriendRequest)
      .mockRejectedValueOnce(apiError(400, { errors }))
      .mockResolvedValueOnce(undefined);
    renderWithQueries(
      <>
        <FriendsPage />
        <Toaster />
      </>,
    );
    const form = within(screen.getByRole('form', { name: 'Add a friend' }));
    await userEvent.type(form.getByLabelText('Their email address'), 'New@Example.com{Enter}');
    await form.findByText('Nobody here uses this email address');
    await userEvent.keyboard('{Enter}');
    await screen.findByText(/^Sent/);
    expect(vi.mocked(api.sendFriendRequest).mock.lastCall?.[0]).toEqual({
      email: 'new@example.com',
    });
  });

  it('shares one category at a time, and only shows what the server confirmed', async () => {
    renderWithQueries(<FriendsPage />);
    const workouts = await screen.findByLabelText<HTMLInputElement>('Workouts');
    expect(workouts.checked).toBe(false);

    vi.mocked(api.updateSharing).mockRejectedValueOnce(apiError(500));
    await userEvent.click(workouts);
    await screen.findByRole('alert');
    expect(workouts.checked).toBe(false);

    vi.mocked(api.updateSharing).mockResolvedValueOnce({ ...nothing, workouts: true });
    await userEvent.click(workouts);
    await waitFor(() => {
      expect(workouts.checked).toBe(true);
    });
    expect(vi.mocked(api.updateSharing).mock.lastCall?.[0]).toEqual({ workouts: true });
  });
});

describe('FriendProfile', () => {
  it('offers exactly the shared categories', async () => {
    vi.mocked(api.fetchFriend).mockResolvedValue({
      ...lina,
      sharing: { ...nothing, bodyWeight: true, nutrition: true },
    });
    renderWithQueries(<FriendProfile friendId="u1" />);
    await screen.findByText('Weight curve');
    const group = within(screen.getByRole('group', { name: 'Shared data' }));
    expect(group.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Body weight',
      'Nutrition',
    ]);
    await click('Nutrition');
    screen.getByText('Food diary');
    expect(screen.queryByText('Weight curve')).toBeNull();
  });

  it("passes the friend's id on, so that we do not see our own data", async () => {
    renderWithQueries(<FriendProfile friendId="u1" />);
    await screen.findByText('Charts of u1');
  });

  it('says when nothing is shared, and when there is no friendship', async () => {
    vi.mocked(api.fetchFriend).mockResolvedValueOnce({ ...lina, sharing: nothing });
    renderWithQueries(<FriendProfile friendId="u1" />);
    await screen.findByText('Lina shares nothing with you yet.');
    cleanup();
    vi.mocked(api.fetchFriend).mockRejectedValueOnce(apiError(404));
    renderWithQueries(<FriendProfile friendId="u9" />);
    await screen.findByText(/You are not friends with this person/);
  });
});
