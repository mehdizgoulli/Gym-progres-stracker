// @vitest-environment jsdom
import type { WorkoutSession } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/api-error';
import { confirmAction } from '@/lib/confirm';

import { deleteSession, fetchSession, fetchSessions } from '../api';

import { SessionList } from './session-list';
import { EditSession, ViewSession } from './session-pages';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/features/exercises', () => ({ ExercisePicker: () => null }));
vi.mock('../api');
vi.mock('@/lib/confirm');

const session: WorkoutSession = {
  id: 's1',
  date: '2026-11-08',
  name: 'Push day',
  notes: 'Slept well',
  templateId: null,
  volumeKg: 1312.5,
  exercises: [
    {
      exercise: {
        id: 'e1',
        name: 'Bench press',
        muscleGroup: 'CHEST',
        loadType: 'EXTERNAL',
        isCustom: false,
      },
      sets: [
        { id: 'a', weightKg: 40, reps: 10, rpe: null, isWarmup: true },
        { id: 'b', weightKg: 102.5, reps: 5, rpe: 8.5, isWarmup: false },
      ],
      records: [
        { type: 'MAX_WEIGHT_AT_REPS', setId: 'b', reps: 5, value: 102.5, previousValue: 100 },
        { type: 'BEST_E1RM', setId: 'b', reps: null, value: 119.58, previousValue: 116.67 },
        { type: 'BEST_SESSION_VOLUME', setId: null, reps: null, value: 512.5, previousValue: 500 },
      ],
    },
  ],
};
const notFound = new ApiError({ type: 'about:blank', title: 'Not Found', status: 404 });

function renderWithQueries(ui: ReactNode) {
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(fetchSession).mockResolvedValue(session);
});
afterEach(cleanup);

describe('ViewSession', () => {
  it('shows sets and celebrates records with the value they beat', async () => {
    renderWithQueries(<ViewSession id="s1" />);
    await screen.findByText(/3 new records/);
    expect(screen.getByText('Heaviest for 5 reps: 102.5 kg (was 100 kg)')).toBeDefined();
    expect(screen.getByText('Best estimated 1RM: 119.6 kg (was 116.7 kg)')).toBeDefined();
    expect(screen.getByText('Most volume in a workout: 512.5 kg (was 500 kg)')).toBeDefined();
    expect(screen.getAllByText('PR')).toHaveLength(1);
    expect(screen.getByText('Warm-up')).toBeDefined();
  });

  it('deletes after confirmation and returns to the list', async () => {
    vi.mocked(confirmAction).mockResolvedValueOnce(false).mockResolvedValue(true);
    renderWithQueries(<ViewSession id="s1" />);
    const remove = await screen.findByRole('button', { name: 'Delete' });
    await userEvent.click(remove);
    expect(deleteSession).not.toHaveBeenCalled();

    await userEvent.click(remove);
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/workouts');
    });
    expect(confirmAction).toHaveBeenCalledTimes(2);
  });

  it('says so when the workout does not exist', async () => {
    vi.mocked(fetchSession).mockRejectedValue(notFound);
    renderWithQueries(<ViewSession id="nope" />);
    await screen.findByText(/This workout does not exist/);
  });
});

it('EditSession opens the grid with the logged values', async () => {
  renderWithQueries(<EditSession id="s1" />);
  const weight = await screen.findByLabelText<HTMLInputElement>('Weight in kg, Bench press set 2');
  expect(weight.value).toBe('102.5');
});

it('SessionList summarizes each workout', async () => {
  vi.mocked(fetchSessions).mockResolvedValue({
    items: [
      {
        id: 's1',
        date: '2026-11-08',
        name: 'Push day',
        exerciseCount: 1,
        setCount: 12,
        volumeKg: 12_345.5,
        recordCount: 2,
      },
    ],
    nextCursor: null,
  });
  renderWithQueries(<SessionList />);
  const item = await screen.findByRole('listitem');
  expect(item.textContent).toContain('Sun, Nov 8, 2026 · 1 exercise · 12 sets · 12,346 kg');
  expect(screen.getByText('2 records')).toBeDefined();
});
