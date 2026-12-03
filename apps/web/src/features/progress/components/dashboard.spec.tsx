// @vitest-environment jsdom
import type { Exercise } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/api-error';

import { fetchRecords, fetchStrengthTrend, fetchTrainedExercises, fetchWeeklyVolume } from '../api';

import { Dashboard } from './dashboard';
import { axisNumberFormatter } from './plot-parts';

vi.mock('../api');
// jsdom has no layout, so the drawings are checked in the browser tests instead.
vi.mock('next/dynamic', () => ({ default: () => () => <div data-testid="plot" /> }));

const exercise = (id: string, name: string): Exercise => ({
  id,
  name,
  muscleGroup: 'CHEST',
  loadType: 'EXTERNAL',
  isCustom: false,
});

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Dashboard />
    </QueryClientProvider>,
  );
}

describe('Dashboard', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchTrainedExercises).mockResolvedValue([
      exercise('e1', 'Bench press'),
      exercise('e2', 'Squat'),
    ]);
    vi.mocked(fetchStrengthTrend).mockResolvedValue([
      { date: '2026-11-02', e1rmKg: 100 },
      { date: '2026-11-09', e1rmKg: 105 },
    ]);
    vi.mocked(fetchWeeklyVolume).mockResolvedValue([
      { weekStart: '2026-11-23', totalKg: 1500, byMuscleGroup: { CHEST: 1000, BACK: 500 } },
      { weekStart: '2026-11-30', totalKg: 300, byMuscleGroup: { CHEST: 300 } },
    ]);
    vi.mocked(fetchRecords).mockResolvedValue({
      items: [
        {
          id: 'r1',
          date: '2026-11-09',
          sessionId: 's1',
          exerciseName: 'Bench press',
          type: 'MAX_WEIGHT_AT_REPS',
          reps: 5,
          value: 90,
          previousValue: 85,
        },
      ],
      nextCursor: null,
    });
  });
  afterEach(cleanup);

  it('says in words and in a table what the strength chart draws', async () => {
    renderDashboard();
    await screen.findByText('Bench press: 105 kg, up 5 kg since Mon, Nov 2, 2026.');
    const card = screen.getByRole('region', { name: 'Estimated 1RM' });
    expect(
      within(card).getByRole('cell', { name: 'Mon, Nov 9, 2026', hidden: true }),
    ).toBeDefined();
  });

  it('switches exercise, period and muscle', async () => {
    renderDashboard();
    await userEvent.selectOptions(await screen.findByLabelText('Exercise'), 'Squat');
    await screen.findByText(/^Squat:/);
    expect(vi.mocked(fetchStrengthTrend).mock.lastCall?.[0].exerciseId).toBe('e2');

    const before = vi.mocked(fetchWeeklyVolume).mock.lastCall?.[0].from ?? '';
    await userEvent.selectOptions(screen.getByLabelText('Period'), 'Last year');
    expect(vi.mocked(fetchWeeklyVolume).mock.lastCall?.[0].from).toSatisfy(
      (from: string) => from < before,
    );

    await userEvent.selectOptions(screen.getByLabelText('Muscle'), 'Back');
    await screen.findByText('0 kg so far this week. The week before: 500 kg.');
  });

  it('links each record to its workout', async () => {
    renderDashboard();
    const link = await screen.findByRole('link', {
      name: /Heaviest for 5 reps: 90 kg \(was 85 kg\)/,
    });
    expect(link.getAttribute('href')).toBe('/workouts/sessions/s1');
  });

  it('helps new users get started instead of showing empty charts', async () => {
    vi.mocked(fetchTrainedExercises).mockResolvedValue([]);
    renderDashboard();
    await screen.findByRole('link', { name: 'Log a workout' });
    expect(fetchWeeklyVolume).not.toHaveBeenCalled();
  });

  it('explains an empty period and a failed chart separately', async () => {
    vi.mocked(fetchStrengthTrend).mockResolvedValue([]);
    vi.mocked(fetchWeeklyVolume).mockRejectedValue(
      new ApiError({ type: 'about:blank', title: 'x', status: 500 }),
    );
    renderDashboard();
    await screen.findByText(/No sets of Bench press in this period/);
    await screen.findByRole('button', { name: 'Try again' });
  });
});

describe('axisNumberFormatter', () => {
  it('uses one style for the whole axis', () => {
    expect([5000, 10_000].map(axisNumberFormatter([500, 12_000]))).toEqual(['5K', '10K']);
    expect(axisNumberFormatter([9000])(5000)).toBe('5,000');
  });
});
