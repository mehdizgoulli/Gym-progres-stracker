// @vitest-environment jsdom
import { addDays } from '@gym/shared';
import type { FriendsOverview, RecordTimelineItem } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { acceptRequest, deleteRequest, fetchFriends } from '@/features/friends/api';
import { fetchRecords } from '@/features/progress/api';

import { NotificationBell } from './notification-bell';

vi.mock('@/features/friends/api');
vi.mock('@/features/progress/api');

const today = new Date().toISOString().slice(0, 10);
const nobody: FriendsOverview = { friends: [], incoming: [], outgoing: [], blocked: [] };
const omar = { id: 'r1', userId: 'u2', displayName: 'Omar', email: 'omar@example.com' };
const record = (id: string, exerciseName: string, date: string): RecordTimelineItem => ({
  id,
  exerciseName,
  date,
  sessionId: 's1',
  type: 'MAX_WEIGHT_AT_REPS',
  reps: 5,
  value: 100,
  previousValue: 95,
});

async function openBell(name: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <NotificationBell />
      <Toaster />
    </QueryClientProvider>,
  );
  await userEvent.click(await screen.findByRole('button', { name }));
}

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchFriends).mockResolvedValue(nobody);
    vi.mocked(fetchRecords).mockResolvedValue({ items: [], nextCursor: null });
  });
  afterEach(cleanup);

  it('counts friend requests and accepts them', async () => {
    vi.mocked(fetchFriends).mockResolvedValueOnce({ ...nobody, incoming: [omar] });
    await openBell('Notifications, 1 new');
    await userEvent.click(screen.getByRole('button', { name: 'Accept Omar' }));
    await screen.findByText('You and Omar are now friends');
    expect(vi.mocked(acceptRequest).mock.calls[0]?.[0]).toBe('r1');
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Accept Omar' })).toBeNull();
    });
  });

  it('declines a request', async () => {
    vi.mocked(fetchFriends).mockResolvedValue({ ...nobody, incoming: [omar] });
    await openBell('Notifications, 1 new');
    await userEvent.click(screen.getByRole('button', { name: 'Decline Omar' }));
    expect(vi.mocked(deleteRequest).mock.calls[0]?.[0]).toBe('r1');
  });

  it('shows the records of the last days only', async () => {
    vi.mocked(fetchRecords).mockResolvedValue({
      items: [record('1', 'Bench press', today), record('2', 'Squat', addDays(today, -30))],
      nextCursor: null,
    });
    await openBell('Notifications');
    const link = await screen.findByRole('link', { name: /Bench press/ });
    expect(link.getAttribute('href')).toBe('/workouts/sessions/s1');
    expect(screen.queryByText('Squat')).toBeNull();
  });

  it('says so when there is nothing', async () => {
    await openBell('Notifications');
    await screen.findByText(/All quiet/);
  });
});
