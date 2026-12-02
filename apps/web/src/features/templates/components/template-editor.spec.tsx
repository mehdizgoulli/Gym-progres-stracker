// @vitest-environment jsdom
import type { Exercise, WorkoutTemplate } from '@gym/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createExercise, fetchExercises } from '@/features/exercises/api';
import { ApiError } from '@/lib/api/api-error';

import { saveTemplate } from '../api';

import { TemplateEditor } from './template-editor';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/features/exercises/api');
vi.mock('../api');

const exercise = (n: number, name: string): Exercise => ({
  id: `01936f0e-8c2b-7a3e-9c4d-00000000000${n}`,
  name,
  muscleGroup: 'CHEST',
  loadType: 'EXTERNAL',
  isCustom: false,
});
const bench = exercise(1, 'Bench press');
const fly = exercise(2, 'Cable fly');
const landmine = { ...exercise(3, 'Landmine press'), isCustom: true };
const template: WorkoutTemplate = {
  id: '01936f0e-8c2b-7a3e-9c4d-0000000000aa',
  name: 'Push day',
  exercises: [{ exercise: bench, targetSets: 5, targetReps: 5 }],
};

function renderEditor(existing?: WorkoutTemplate) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <TemplateEditor template={existing} />
    </QueryClientProvider>,
  );
}
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save template' }));

describe('TemplateEditor', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fetchExercises).mockResolvedValue({ items: [bench, fly], nextCursor: null });
    vi.mocked(saveTemplate).mockResolvedValue(template);
  });
  afterEach(cleanup);

  it('creates a template from picked exercises in order', async () => {
    renderEditor();
    await userEvent.type(screen.getByLabelText('Template name'), 'Push day');
    await userEvent.click(await screen.findByRole('button', { name: 'Add Cable fly' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add Bench press' }));
    const sets = screen.getByLabelText(/^Sets for Bench press/);
    await userEvent.clear(sets);
    await userEvent.type(sets, '5');
    await save();

    expect(saveTemplate).toHaveBeenCalledWith(undefined, {
      name: 'Push day',
      exercises: [
        { exerciseId: fly.id, targetSets: 3, targetReps: 10 },
        { exerciseId: bench.id, targetSets: 5, targetReps: 10 },
      ],
    });
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/workouts');
    });
  });

  it('does not offer an exercise that is already in the template', async () => {
    renderEditor(template);
    const added = await screen.findByRole<HTMLButtonElement>('button', {
      name: 'Bench press, added',
    });
    expect(added.disabled).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'Remove Bench press' }));
    expect(screen.getByRole('button', { name: 'Add Bench press' })).toBeDefined();
  });

  it('explains what is missing instead of saving', async () => {
    renderEditor();
    await save();
    await screen.findByText('Enter a name');
    await screen.findByText('Add at least one exercise');
    expect(saveTemplate).not.toHaveBeenCalled();
  });

  it.each(['', '0', '2.5', 'abc', '21'])('rejects %j sets', async (value) => {
    renderEditor(template);
    const sets = screen.getByLabelText(/^Sets for Bench press/);
    await userEvent.clear(sets);
    if (value !== '') await userEvent.type(sets, value);
    await save();
    await screen.findByText('Enter a whole number from 1 to 20');
    expect(saveTemplate).not.toHaveBeenCalled();
  });

  it('keeps the form and shows the reason when saving fails', async () => {
    vi.mocked(saveTemplate).mockRejectedValue(
      new ApiError({
        type: 'about:blank',
        title: 'Validation Failed',
        status: 400,
        errors: [{ path: 'exercises', message: 'One of these exercises no longer exists' }],
      }),
    );
    renderEditor(template);
    await save();
    await screen.findByText('One of these exercises no longer exists');
    expect(push).not.toHaveBeenCalled();
  });

  it('creates a custom exercise from the search text and adds it', async () => {
    vi.mocked(createExercise).mockResolvedValue(landmine);
    renderEditor();
    await userEvent.type(screen.getByLabelText('Search exercises'), 'Landmine press');
    await userEvent.click(screen.getByRole('button', { name: 'Create a custom exercise' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create and add' }));

    expect(createExercise).toHaveBeenCalledWith({
      name: 'Landmine press',
      muscleGroup: 'CHEST',
      loadType: 'EXTERNAL',
    });
    const list = await screen.findByRole('list', { name: 'Exercises in this template' });
    expect(within(list).getByText('Landmine press')).toBeDefined();
  });
});
