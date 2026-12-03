import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NotFoundError, ValidationError } from '../../common/errors/domain-errors.js';
import type { NutritionGoalsService } from '../nutrition-goals/nutrition-goals.service.js';
import type { UsersService } from '../users/users.service.js';

import type { BodyMetricsRepository } from './body-metrics.repository.js';
import { BodyMetricsService } from './body-metrics.service.js';

const input = {
  date: '2026-12-03',
  metrics: [{ type: 'BODY_WEIGHT' as const, value: 80 }],
};

describe('BodyMetricsService', () => {
  const repo = {
    save: vi.fn(),
    list: vi.fn(),
    findLatest: vi.fn(),
    findValues: vi.fn(),
    delete: vi.fn(),
  };
  const assertNotInFuture = vi.fn();
  const recalculate = vi.fn();
  const service = new BodyMetricsService(
    repo as unknown as BodyMetricsRepository,
    { assertNotInFuture } as unknown as UsersService,
    { recalculate } as unknown as NutritionGoalsService,
  );

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('checks the date before saving', async () => {
    repo.save.mockResolvedValue([]);
    await service.save('u', input);
    expect(repo.save).toHaveBeenCalledWith('u', input);

    repo.save.mockClear();
    assertNotInFuture.mockRejectedValue(new ValidationError([]));
    await expect(service.save('u', input)).rejects.toThrow(ValidationError);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('recalculates nutrition goals for body weight only', async () => {
    repo.save.mockResolvedValue([{ type: 'WAIST' }]);
    await service.save('u', input);
    expect(recalculate).not.toHaveBeenCalled();
    repo.save.mockResolvedValue([{ type: 'WAIST' }, { type: 'BODY_WEIGHT' }]);
    await service.save('u', input);
    expect(recalculate).toHaveBeenCalledWith('u');
  });

  it('reads the six days before the range for the average', async () => {
    repo.findValues.mockResolvedValue([
      { date: '2026-11-04', value: 80 },
      { date: '2026-11-10', value: 82 },
    ]);
    const query = { type: 'BODY_WEIGHT' as const, from: '2026-11-10', to: '2026-11-30' };
    await expect(service.getTrend('u', query)).resolves.toEqual([
      { date: '2026-11-10', value: 82, average: 81 },
    ]);
    expect(repo.findValues).toHaveBeenCalledWith('u', { ...query, from: '2026-11-04' });
  });

  it('scopes lists and deletions to the user', async () => {
    repo.list.mockResolvedValue([]);
    repo.findLatest.mockResolvedValue([]);
    await service.list('u', { type: 'WAIST', limit: 5 });
    await service.getLatest('u');
    expect(repo.list).toHaveBeenCalledWith('u', { type: 'WAIST', limit: 5 });
    expect(repo.findLatest).toHaveBeenCalledWith('u');

    repo.delete.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await expect(service.delete('u', 'm')).resolves.toBeUndefined();
    await expect(service.delete('u', 'm')).rejects.toThrow(NotFoundError);
  });
});
