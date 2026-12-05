// @vitest-environment jsdom
import type { Exercise, WorkoutTemplate } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmHost } from '@/components/confirm-host';
import { Toaster } from '@/components/ui/toaster';
import { fetchBests } from '@/features/progress/api';
import { fetchLastPerformances, saveSession } from '@/features/sessions/api';
import { fetchTemplate } from '@/features/templates/api';
import { useSession } from '@/lib/auth/use-session';

import { clearLiveWorkouts } from '../live-store';

import { LiveWorkoutPage } from './live-workout-page';

vi.mock('@/features/progress/api');
vi.mock('@/features/sessions/api');
vi.mock('@/features/templates/api');
vi.mock('@/features/exercises', () => ({ ExercisePicker: () => null }));
vi.mock('@/lib/auth/use-session');
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const BENCH = '01936f0e-8c2b-7a3e-9c4d-000000000001';
const bench: Exercise = {
  id: BENCH,
  name: 'Barbell bench press',
  muscleGroup: 'CHEST',
  loadType: 'EXTERNAL',
  isCustom: false,
};
const template: WorkoutTemplate = {
  id: '01936f0e-8c2b-7a3e-9c4d-0000000000aa',
  name: 'Push day',
  exercises: [{ exercise: bench, targetSets: 2, targetReps: 5 }],
};
const STORAGE_KEY = 'gym-tracker.live-workout.u1';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LiveWorkoutPage templateId={template.id} />
      <ConfirmHost />
      <Toaster />
    </QueryClientProvider>,
  );
}
const set = (name: string) =>
  within(screen.getByRole('list', { name: 'Sets of Barbell bench press' })).getByRole('button', {
    name,
  });

describe('LiveWorkoutPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    clearLiveWorkouts();
    vi.mocked(useSession).mockReturnValue({
      status: 'authenticated',
      user: { id: 'u1', unitSystem: 'METRIC', timezone: 'UTC' },
    } as ReturnType<typeof useSession>);
    vi.mocked(fetchTemplate).mockResolvedValue(template);
    vi.mocked(fetchLastPerformances).mockResolvedValue([
      {
        exerciseId: BENCH,
        date: '2026-11-30',
        sets: [
          { id: 'a', weightKg: 80, reps: 5, rpe: null, isWarmup: false },
          { id: 'b', weightKg: 80, reps: 5, rpe: null, isWarmup: false },
        ],
      },
    ]);
    vi.mocked(fetchBests).mockResolvedValue([
      { exerciseId: BENCH, e1rmKg: 93.33, weightByReps: { '5': 80 } },
    ]);
    vi.mocked(saveSession).mockResolvedValue({ id: 's1' } as Awaited<
      ReturnType<typeof saveSession>
    >);
  });
  afterEach(cleanup);

  it('starts from the template with last time, keeps it on the device, and shows the plates', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Barbell bench press' });
    screen.getByText('To beat: 80 kg × 5');
    screen.getByText('Each side: 25 + 5 kg');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({
      name: 'Push day',
    });
  });

  it('starts the rest timer, celebrates a record once, and saves only ticked sets', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Set 1 done' }));
    await screen.findByRole('timer');
    expect(screen.queryByRole('dialog')).toBeNull();

    const weight = screen.getByLabelText('kg, Set 2');
    await userEvent.clear(weight);
    await userEvent.type(weight, '82,5');
    await userEvent.click(set('Set 2 done'));
    const record = await screen.findByRole('dialog', { name: 'New record!' });
    within(record).getByText('Best estimated 1RM: 96.3 kg, was 93.3 kg');
    await userEvent.click(within(record).getByRole('button', { name: 'Keep going' }));

    await userEvent.click(screen.getByRole('button', { name: 'Add set' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Save workout' }));
    expect(vi.mocked(saveSession).mock.calls[0]?.[1].exercises).toEqual([
      {
        exerciseId: BENCH,
        sets: [
          { weightKg: 80, reps: 5, rpe: null, isWarmup: false },
          { weightKg: 82.5, reps: 5, rpe: null, isWarmup: false },
        ],
      },
    ]);
    expect(push).toHaveBeenCalledWith('/workouts/sessions/s1');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('explains a set that is not complete instead of ticking it', async () => {
    renderPage();
    await userEvent.clear(await screen.findByLabelText('Reps, Set 1'));
    await userEvent.click(set('Set 1 done'));
    await screen.findByText('Enter whole reps from 1 to 500');
    expect(screen.queryByRole('timer')).toBeNull();
  });

  it('continues a workout after a reload, and the rest ends with a message', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Set 1 done' }));
    cleanup();
    renderPage();
    await screen.findByRole('timer');
    expect(fetchTemplate).toHaveBeenCalledOnce();
    await act(() => vi.advanceTimersByTimeAsync(121_000));
    await screen.findByText('Rest is over. Next set!');
    vi.useRealTimers();
  });

  it('asks before throwing the workout away', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Discard workout' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(push).toHaveBeenCalledWith('/workouts');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
