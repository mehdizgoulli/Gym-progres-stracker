import { saveWorkoutSessionSchema } from '@gym/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NotFoundError, ValidationError } from '../../common/errors/domain-errors.js';
import type { ExercisesService } from '../exercises/exercises.service.js';
import type { UsersService } from '../users/users.service.js';
import type { WorkoutTemplatesService } from '../workout-templates/workout-templates.service.js';

import type { WorkoutSessionsRepository } from './workout-sessions.repository.js';
import { WorkoutSessionsService } from './workout-sessions.service.js';

const exerciseId = '01936f0e-8c2b-7a3e-9c4d-000000000001';
const templateId = '01936f0e-8c2b-7a3e-9c4d-000000000002';
const input = (overrides = {}) =>
  saveWorkoutSessionSchema.parse({
    date: '2026-12-02',
    name: 'Push',
    exercises: [{ exerciseId, sets: [{ weightKg: 60, reps: 5 }] }],
    ...overrides,
  });

describe('WorkoutSessionsService', () => {
  const repo = {
    list: vi.fn(),
    find: vi.fn(),
    create: vi.fn(),
    replace: vi.fn(),
    delete: vi.fn(),
    findLastPerformances: vi.fn(),
  };
  const areAllVisible = vi.fn();
  const getTemplate = vi.fn();
  const getProfile = vi.fn();
  const service = new WorkoutSessionsService(
    repo as unknown as WorkoutSessionsRepository,
    { areAllVisible } as unknown as ExercisesService,
    { get: getTemplate } as unknown as WorkoutTemplatesService,
    { getProfile } as unknown as UsersService,
  );

  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z') });
    areAllVisible.mockResolvedValue(true);
    getProfile.mockResolvedValue({ timezone: 'UTC' });
    repo.create.mockResolvedValue({ id: 's' });
    repo.replace.mockResolvedValue({ id: 's' });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects future dates and invisible exercises, on create and replace', async () => {
    const future = input({ date: '2026-12-03' });
    await expect(service.create('u', future)).rejects.toThrow(ValidationError);
    await expect(service.replace('u', 's', future)).rejects.toThrow(ValidationError);
    areAllVisible.mockResolvedValue(false);
    await expect(service.create('u', input())).rejects.toThrow(ValidationError);
    await expect(service.replace('u', 's', input())).rejects.toThrow(ValidationError);
    expect(repo.create).not.toHaveBeenCalled();
    expect(repo.replace).not.toHaveBeenCalled();
  });

  it('checks that the template belongs to the user', async () => {
    getTemplate.mockRejectedValue(new NotFoundError('WorkoutTemplate'));
    await expect(service.create('u', input({ templateId }))).rejects.toThrow(NotFoundError);
    expect(getTemplate).toHaveBeenCalledWith('u', templateId);
    await expect(service.create('u', input())).resolves.toEqual({ id: 's' });
  });

  it('throws NotFoundError for sessions the user does not own', async () => {
    repo.find.mockResolvedValue(null);
    repo.replace.mockResolvedValue(null);
    repo.delete.mockResolvedValue(false);
    await expect(service.get('u', 's')).rejects.toThrow(NotFoundError);
    await expect(service.replace('u', 's', input())).rejects.toThrow(NotFoundError);
    await expect(service.delete('u', 's')).rejects.toThrow(NotFoundError);
  });

  it('scopes reads to the user', async () => {
    repo.list.mockResolvedValue([]);
    repo.findLastPerformances.mockResolvedValue([]);
    const query = { exerciseIds: [exerciseId], onOrBefore: '2026-12-02' };
    await expect(service.list('u', { limit: 5 })).resolves.toEqual({ items: [], nextCursor: null });
    await service.getLastPerformances('u', query);
    expect(repo.findLastPerformances).toHaveBeenCalledWith('u', query);
  });
});
