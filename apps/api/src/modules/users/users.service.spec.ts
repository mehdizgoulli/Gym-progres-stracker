import { afterEach, describe, expect, it, vi } from 'vitest';

import { UnauthorizedError, ValidationError } from '../../common/errors/domain-errors.js';
import type { NutritionGoalsService } from '../nutrition-goals/nutrition-goals.service.js';

import type { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

const serviceReturning = (result: unknown) => {
  const repo = {
    findProfile: vi.fn().mockResolvedValue(result),
    updateProfile: vi.fn().mockResolvedValue(result),
  };
  const recalculate = vi.fn();
  const service = new UsersService(
    repo as unknown as UsersRepository,
    { recalculate } as unknown as NutritionGoalsService,
  );
  return { repo, recalculate, service };
};

describe('UsersService', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('scopes reads and updates to the given user', async () => {
    const { repo, recalculate, service } = serviceReturning({ id: 'user-1' });
    await service.getProfile('user-1');
    await service.updateProfile('user-1', { displayName: 'Sam' });
    expect(repo.findProfile).toHaveBeenCalledWith('user-1');
    expect(recalculate).toHaveBeenCalledWith('user-1');
    expect(repo.updateProfile).toHaveBeenCalledWith('user-1', { displayName: 'Sam' });
  });

  it('treats a deleted account as unauthenticated', async () => {
    const { service } = serviceReturning(null);
    await expect(service.getProfile('user-1')).rejects.toThrow(UnauthorizedError);
    await expect(service.updateProfile('user-1', {})).rejects.toThrow(UnauthorizedError);
  });

  it("decides what is in the future by the user's own calendar", async () => {
    vi.useFakeTimers({ now: new Date('2026-12-02T23:30:00Z') });
    const { service } = serviceReturning({ timezone: 'Africa/Tunis' });
    await expect(service.assertNotInFuture('user-1', '2026-12-03')).resolves.toBeUndefined();
    await expect(service.assertNotInFuture('user-1', '2026-12-04')).rejects.toThrow(
      ValidationError,
    );
  });
});
