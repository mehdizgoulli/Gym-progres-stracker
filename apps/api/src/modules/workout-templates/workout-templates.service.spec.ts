import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NotFoundError, ValidationError } from '../../common/errors/domain-errors.js';
import type { ExercisesService } from '../exercises/exercises.service.js';
import type { UsersService } from '../users/users.service.js';

import type { WorkoutTemplatesRepository } from './workout-templates.repository.js';
import { WorkoutTemplatesService } from './workout-templates.service.js';

const exercises = [{ exerciseId: 'e1', targetSets: 3, targetReps: 8 }];

describe('WorkoutTemplatesService', () => {
  const repo = {
    listUsage: vi.fn(),
    list: vi.fn(),
    find: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const areAllVisible = vi.fn();
  const service = new WorkoutTemplatesService(
    repo as unknown as WorkoutTemplatesRepository,
    { areAllVisible } as unknown as ExercisesService,
    { today: () => Promise.resolve('2026-12-03') } as unknown as UsersService,
  );

  beforeEach(() => {
    vi.resetAllMocks();
    areAllVisible.mockResolvedValue(true);
  });

  it('returns a page', async () => {
    repo.list.mockResolvedValue([]);
    await expect(service.list('u', { limit: 5 })).resolves.toEqual({ items: [], nextCursor: null });
  });

  it('suggests the template whose turn it is', async () => {
    repo.listUsage.mockResolvedValue([
      { id: 'push', lastDoneOn: '2026-12-02' },
      { id: 'pull', lastDoneOn: '2026-11-30' },
    ]);
    repo.find.mockResolvedValue({ id: 'pull' });
    await expect(service.getNext('u')).resolves.toEqual({
      next: { template: { id: 'pull' }, lastDoneOn: '2026-11-30' },
    });
    expect(repo.find).toHaveBeenCalledWith('u', 'pull');
  });

  it('suggests nothing without templates', async () => {
    repo.listUsage.mockResolvedValue([]);
    await expect(service.getNext('u')).resolves.toEqual({ next: null });
  });

  it('does not save exercises the user cannot see', async () => {
    areAllVisible.mockResolvedValue(false);
    await expect(service.create('u', { name: 'A', exercises })).rejects.toThrow(ValidationError);
    await expect(service.update('u', 't', { exercises })).rejects.toThrow(ValidationError);
    expect(areAllVisible).toHaveBeenCalledWith('u', ['e1']);
    expect(repo.create).not.toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('renames without checking exercises', async () => {
    repo.update.mockResolvedValue({ id: 't' });
    await service.update('u', 't', { name: 'B' });
    expect(areAllVisible).not.toHaveBeenCalled();
    expect(repo.update).toHaveBeenCalledWith('u', 't', { name: 'B' });
  });

  it('creates when every exercise is visible', async () => {
    repo.create.mockResolvedValue({ id: 't' });
    await expect(service.create('u', { name: 'A', exercises })).resolves.toEqual({ id: 't' });
  });

  it('throws NotFoundError for templates the user does not own', async () => {
    repo.find.mockResolvedValue(null);
    repo.update.mockResolvedValue(null);
    repo.delete.mockResolvedValue(false);
    await expect(service.get('u', 't')).rejects.toThrow(NotFoundError);
    await expect(service.update('u', 't', {})).rejects.toThrow(NotFoundError);
    await expect(service.delete('u', 't')).rejects.toThrow(NotFoundError);
  });
});
