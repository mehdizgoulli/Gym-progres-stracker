// @vitest-environment jsdom
import { addDays } from '@gym/shared';
import type { Exercise, FriendRanking, NutritionGoal, WorkoutSessionSummary } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster } from '@/components/ui/toaster';
import { fetchLatestMetrics, saveBodyMetrics } from '@/features/body/api';
import { fetchDay } from '@/features/diary/api';
import { fetchRanking } from '@/features/friends/api';
import { fetchNutritionGoal } from '@/features/nutrition/api';
import { fetchLastPerformances, fetchSessions } from '@/features/sessions/api';
import { fetchNextWorkout } from '@/features/templates/api';

import { Home } from './home';

vi.mock('@/features/body/api');
vi.mock('@/features/diary/api');
vi.mock('@/features/friends/api');
vi.mock('@/features/nutrition/api');
vi.mock('@/features/sessions/api');
vi.mock('@/features/templates/api');
vi.mock('@/features/progress', () => ({ Dashboard: () => null }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const today = new Date().toISOString().slice(0, 10);
const bench: Exercise = {
  id: 'e1',
  name: 'Bench press',
  muscleGroup: 'CHEST',
  loadType: 'EXTERNAL',
  isCustom: false,
};
const pushDay = {
  id: 't1',
  name: 'Push day',
  exercises: [{ exercise: bench, targetSets: 3, targetReps: 5 }],
};
const done: WorkoutSessionSummary = {
  id: 's1',
  date: today,
  name: 'Leg day',
  exerciseCount: 3,
  setCount: 12,
  volumeKg: 6480,
  recordCount: 1,
};
const person = (userId: string, displayName: string, workoutCount: number, isMe = false) => ({
  userId,
  displayName,
  workoutCount,
  isMe,
});
const ranking = (...entries: FriendRanking['entries']): FriendRanking => ({
  weekStart: today,
  entries,
});
const region = (name: string) => within(screen.getByRole('region', { name }));

function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Home />
      <Toaster />
    </QueryClientProvider>,
  );
}

describe('Home', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchNextWorkout).mockResolvedValue({
      next: { template: pushDay, lastDoneOn: addDays(today, -3) },
    });
    vi.mocked(fetchSessions).mockResolvedValue({ items: [], nextCursor: null });
    vi.mocked(fetchLastPerformances).mockResolvedValue([
      {
        exerciseId: 'e1',
        date: addDays(today, -3),
        sets: [{ id: 'l1', weightKg: 80, reps: 5, rpe: null, isWarmup: false }],
      },
    ]);
    vi.mocked(fetchRanking).mockResolvedValue(ranking(person('me', 'Sam', 0, true)));
    vi.mocked(fetchDay).mockResolvedValue({
      date: today,
      entries: [],
      totals: { kcal: 1440, proteinG: 92, carbsG: 182, fatG: 32, incomplete: [] },
    });
    vi.mocked(fetchNutritionGoal).mockResolvedValue({
      goal: { calories: 2483, proteinG: 160, carbsG: 306, fatG: 69 } as NutritionGoal,
      missing: [],
    });
    vi.mocked(fetchLatestMetrics).mockResolvedValue([]);
  });
  afterEach(cleanup);

  it('suggests the next workout with the set to beat', async () => {
    renderHome();
    const tile = region('Today’s workout');
    await tile.findByText('Beat 80 kg × 5 on Bench press');
    tile.getByText('Up next, last done 3 days ago');
    expect(tile.getByRole('link', { name: 'Log this workout' }).getAttribute('href')).toBe(
      '/workouts/sessions/new?template=t1',
    );
  });

  it('shows the workout of today once it is done', async () => {
    vi.mocked(fetchSessions).mockResolvedValue({ items: [done], nextCursor: null });
    renderHome();
    await region('Today’s workout').findByText('12 sets, 6,480 kg, 1 new record');
  });

  it('helps without templates, friends and targets', async () => {
    vi.mocked(fetchNextWorkout).mockResolvedValue({ next: null });
    vi.mocked(fetchNutritionGoal).mockResolvedValue({ goal: null, missing: ['GOAL'] });
    renderHome();
    await screen.findByRole('link', { name: 'Create a template' });
    await screen.findByRole('link', { name: 'Add a friend' });
    await screen.findByRole('link', { name: 'Calculate my targets' });
  });

  it('says how much food is left, or how much was too much', async () => {
    renderHome();
    await region('Today’s food').findByText('1,043');
    screen.getByText('kcal left of 2,483');
    cleanup();

    vi.mocked(fetchNutritionGoal).mockResolvedValue({
      goal: { calories: 1400, proteinG: 1, carbsG: 1, fatG: 1 } as NutritionGoal,
      missing: [],
    });
    renderHome();
    await region('Today’s food').findByText('kcal over 1,400');
  });

  it('always shows our own place in the ranking', async () => {
    const friends = ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => person(name, name, 3));
    vi.mocked(fetchRanking).mockResolvedValue(ranking(...friends, person('me', 'Sam', 1, true)));
    renderHome();
    await screen.findByText('You');
    expect(region('You and your friends').getAllByRole('listitem')).toHaveLength(5);
  });

  it('logs body weight in a pop-up, and refuses typos', async () => {
    renderHome();
    await userEvent.click(await screen.findByRole('button', { name: 'Log weight' }));
    await userEvent.keyboard('784{Enter}');
    await screen.findByText('Enter a weight from 25 to 350 kg');
    expect(saveBodyMetrics).not.toHaveBeenCalled();

    await userEvent.keyboard('{Backspace},4{Enter}');
    await screen.findByText('Body weight saved');
    expect(vi.mocked(saveBodyMetrics).mock.calls[0]?.[0]).toEqual({
      date: today,
      metrics: [{ type: 'BODY_WEIGHT', value: 78.4 }],
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });
});
