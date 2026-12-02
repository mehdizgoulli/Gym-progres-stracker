import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConflictError, NotFoundError } from '../../common/errors/domain-errors.js';

import type { ExercisesRepository } from './exercises.repository.js';
import { ExercisesService } from './exercises.service.js';

const input = { name: 'Row', muscleGroup: 'BACK', loadType: 'EXTERNAL' } as const;

describe('ExercisesService', () => {
  const repo = {
    list: vi.fn(),
    countVisible: vi.fn(),
    create: vi.fn(),
    updateOwned: vi.fn(),
    deleteOwned: vi.fn(),
  };
  const service = new ExercisesService(repo as unknown as ExercisesRepository);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns a page', async () => {
    repo.list.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
    await expect(service.list('u', { limit: 1 })).resolves.toEqual({
      items: [{ id: 'a' }],
      nextCursor: 'a',
    });
  });

  it('requires every exercise to be visible', async () => {
    repo.countVisible.mockResolvedValue(1);
    await expect(service.areAllVisible('u', ['a'])).resolves.toBe(true);
    await expect(service.areAllVisible('u', ['a', 'b'])).resolves.toBe(false);
  });

  it('reports a taken name as a conflict', async () => {
    repo.create.mockResolvedValue('name_taken');
    repo.updateOwned.mockResolvedValue('name_taken');
    await expect(service.create('u', input)).rejects.toThrow(ConflictError);
    await expect(service.update('u', 'a', input)).rejects.toThrow(ConflictError);
  });

  it('passes the owner to every write', async () => {
    repo.create.mockResolvedValue({ id: 'a' });
    repo.updateOwned.mockResolvedValue({ id: 'a' });
    repo.deleteOwned.mockResolvedValue('deleted');
    await service.create('u', input);
    await service.update('u', 'a', input);
    await service.delete('u', 'a');
    expect(repo.create).toHaveBeenCalledWith('u', input);
    expect(repo.updateOwned).toHaveBeenCalledWith('u', 'a', input);
    expect(repo.deleteOwned).toHaveBeenCalledWith('u', 'a');
  });

  it('maps missing and in-use exercises to errors', async () => {
    repo.updateOwned.mockResolvedValue(null);
    await expect(service.update('u', 'a', input)).rejects.toThrow(NotFoundError);
    repo.deleteOwned.mockResolvedValueOnce('not_found').mockResolvedValueOnce('in_use');
    await expect(service.delete('u', 'a')).rejects.toThrow(NotFoundError);
    await expect(service.delete('u', 'a')).rejects.toThrow(ConflictError);
  });
});
