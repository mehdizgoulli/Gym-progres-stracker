import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { UnauthorizedError } from '../../common/errors/domain-errors.js';

import type { NutritionGoalsRepository } from './nutrition-goals.repository.js';
import { NutritionGoalsService } from './nutrition-goals.service.js';

const inputs = {
  timezone: 'Africa/Tunis',
  sex: 'FEMALE',
  birthDate: '2000-01-01',
  heightCm: 165,
  activityLevel: 'LIGHT',
  goal: 'MAINTAIN',
  weightKg: 60,
};

describe('NutritionGoalsService', () => {
  const repo = { findInputs: vi.fn(), findValidOn: vi.fn(), recalculate: vi.fn() };
  const service = new NutritionGoalsService(repo as unknown as NutritionGoalsRepository);

  beforeEach(() => {
    vi.resetAllMocks();
    // Already 3 December in Tunis.
    vi.useFakeTimers({ now: new Date('2026-12-02T23:30:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses the user's today unless a date is given", async () => {
    repo.findInputs.mockResolvedValue(inputs);
    repo.findValidOn.mockResolvedValue(null);
    await expect(service.getStatus('u', {})).resolves.toEqual({ goal: null, missing: [] });
    expect(repo.findValidOn).toHaveBeenLastCalledWith('u', '2026-12-03');
    await service.getStatus('u', { date: '2026-11-01' });
    expect(repo.findValidOn).toHaveBeenLastCalledWith('u', '2026-11-01');
  });

  it('treats a deleted account as unauthenticated', async () => {
    repo.findInputs.mockResolvedValue(null);
    await expect(service.getStatus('u', {})).rejects.toThrow(UnauthorizedError);
  });

  it("starts the new goal on the user's today", async () => {
    await service.recalculate('u');
    const calculate = repo.recalculate.mock.calls[0]?.[1] as (value: unknown) => unknown;
    expect(calculate(inputs)).toMatchObject({ validFrom: '2026-12-03' });
  });
});
