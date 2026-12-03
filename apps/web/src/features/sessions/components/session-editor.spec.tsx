// @vitest-environment jsdom
import type { Exercise, WorkoutSession } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useUserSettings } from '@/lib/auth/use-user-settings';
import { confirmAction } from '@/lib/confirm';

import { fetchLastPerformances, saveSession } from '../api';
import { fieldsForNewSession, fieldsFromSession } from '../session-form';
import type { SessionFields } from '../session-form';

import { SessionEditor } from './session-editor';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/features/exercises', () => ({ ExercisePicker: () => null }));
vi.mock('@/lib/auth/use-user-settings');
vi.mock('../api');
vi.mock('@/lib/confirm');

const bench: Exercise = {
  id: '01936f0e-8c2b-7a3e-9c4d-000000000001',
  name: 'Bench press',
  muscleGroup: 'CHEST',
  loadType: 'EXTERNAL',
  isCustom: false,
};
const template = {
  id: '01936f0e-8c2b-7a3e-9c4d-0000000000aa',
  name: 'Push day',
  exercises: [{ exercise: bench, targetSets: 1, targetReps: 5 }],
};
const loggedSet = (id: string, weightKg: number, reps: number) => ({
  id,
  weightKg,
  reps,
  rpe: null,
  isWarmup: false,
});
const session: WorkoutSession = {
  id: '01936f0e-8c2b-7a3e-9c4d-0000000000bb',
  date: '2026-11-08',
  name: 'Push day',
  notes: '',
  templateId: null,
  volumeKg: 0,
  exercises: [
    { exercise: bench, sets: [loggedSet('a', 60, 5), loggedSet('b', 65, 5)], records: [] },
  ],
};

function renderEditor(
  initialFields: SessionFields = fieldsForNewSession('2026-11-15', template),
  sessionId?: string,
) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SessionEditor initialFields={initialFields} sessionId={sessionId} templateId={template.id} />
    </QueryClientProvider>,
  );
}
const weight = (set: number, unit = 'kg') =>
  screen.getByLabelText<HTMLInputElement>(`Weight in ${unit}, Bench press set ${set}`);
const reps = (set: number) =>
  screen.getByLabelText<HTMLInputElement>(`Reps, Bench press set ${set}`);
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save workout' }));
const savedSets = () => vi.mocked(saveSession).mock.calls[0]?.[1].exercises[0]?.sets;

describe('SessionEditor', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(useUserSettings).mockReturnValue({ units: 'METRIC', timezone: 'UTC' });
    vi.mocked(fetchLastPerformances).mockResolvedValue([]);
    vi.mocked(saveSession).mockResolvedValue(session);
  });
  afterEach(cleanup);

  it('logs sets with the keyboard: Tab to reps, Enter adds the next set', async () => {
    renderEditor();
    // No pauses between keys: digits typed right after Enter must already reach the next set.
    const fastTypist = userEvent.setup({ delay: null });
    await fastTypist.click(weight(1));
    await fastTypist.keyboard('62,5{Tab}5{Enter}65{Tab}4');
    await save();

    expect(vi.mocked(saveSession).mock.calls[0]).toEqual([
      undefined,
      expect.objectContaining({ name: 'Push day', date: '2026-11-15', templateId: template.id }),
    ]);
    expect(savedSets()).toMatchObject([
      { weightKg: 62.5, reps: 5 },
      { weightKg: 65, reps: 4 },
    ]);
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith(`/workouts/sessions/${session.id}`);
    });
  });

  it('marks warm-ups and removes sets with shortcuts', async () => {
    renderEditor(fieldsFromSession(session), session.id);
    await userEvent.click(weight(1));
    await userEvent.keyboard('{Alt>}[KeyW]{/Alt}');
    await userEvent.click(reps(2));
    await userEvent.keyboard('{Alt>}{Backspace}{/Alt}');
    expect(document.activeElement).toBe(weight(1));
    await save();

    expect(vi.mocked(saveSession).mock.calls[0]?.[0]).toBe(session.id);
    expect(savedSets()).toEqual([{ weightKg: 60, reps: 5, rpe: null, isWarmup: true }]);
  });

  it('keeps the right values when an earlier set is removed', async () => {
    renderEditor(fieldsFromSession(session), session.id);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Bench press set 1' }));
    expect(weight(1).value).toBe('65');
    await save();
    expect(savedSets()).toMatchObject([{ weightKg: 65 }]);
  });

  it('shows what to beat as placeholders, not as values', async () => {
    vi.mocked(fetchLastPerformances).mockResolvedValue([
      { exerciseId: bench.id, date: '2026-11-08', sets: [loggedSet('a', 60, 8)] },
    ]);
    renderEditor();
    expect(reps(1).placeholder).toBe('5');
    await screen.findByText('Last time, Sun, Nov 8, 2026: 60 × 8');
    expect([weight(1).placeholder, reps(1).placeholder]).toEqual(['60', '8']);
    expect([weight(1).value, reps(1).value]).toEqual(['', '']);
  });

  it('converts pounds, without changing sets that were not touched', async () => {
    vi.mocked(useUserSettings).mockReturnValue({ units: 'IMPERIAL', timezone: 'UTC' });
    renderEditor(fieldsFromSession(session), session.id);
    expect(weight(1, 'lb').value).toBe('132.3');
    await userEvent.clear(weight(2, 'lb'));
    await userEvent.type(weight(2, 'lb'), '135');
    await save();
    expect(savedSets()).toMatchObject([{ weightKg: 60 }, { weightKg: 61.23 }]);
  });

  it('explains mistakes next to the set and does not save', async () => {
    renderEditor();
    await save();
    await screen.findByText('Log at least one set');
    await userEvent.type(weight(1), '60');
    await save();
    await screen.findByText(/Enter whole reps/);
    expect(saveSession).not.toHaveBeenCalled();
  });

  it('asks before leaving with unsaved changes', async () => {
    vi.mocked(confirmAction).mockResolvedValueOnce(false).mockResolvedValue(true);
    renderEditor();
    await userEvent.type(weight(1), '60');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    screen.getByRole('link', { name: 'Cancel' }).dispatchEvent(click);
    expect(confirmAction).toHaveBeenCalledOnce();
    expect(click.defaultPrevented).toBe(true);
    expect(push).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('link', { name: 'Cancel' }));
    expect(push).toHaveBeenCalledWith('/workouts');
  });
});
