import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NotFoundError } from '../../common/errors/domain-errors.js';

import type { FriendAccessPolicy } from './friend-access.policy.js';
import { FriendDataService } from './friend-data.service.js';

const range = { from: '2026-11-01', to: '2026-11-30' };
const page = { limit: 5 };
const day = { date: '2026-11-02' };

describe('FriendDataService', () => {
  const assertCanView = vi.fn();
  const read = vi.fn();
  const everyService = new Proxy({}, { get: () => read });
  const service = new FriendDataService(
    { assertCanView } as unknown as FriendAccessPolicy,
    ...([everyService, everyService, everyService, everyService, everyService] as never[] as [
      never,
      never,
      never,
      never,
      never,
    ]),
  );

  beforeEach(() => {
    vi.resetAllMocks();
    read.mockResolvedValue({});
  });

  const calls: [string, () => Promise<unknown>][] = [
    ['workouts', () => service.listSessions('v', 'o', page)],
    ['workouts', () => service.getSession('v', 'o', 's')],
    ['workouts', () => service.getTrainedExercises('v', 'o')],
    ['workouts', () => service.getStrengthTrend('v', 'o', { ...range, exerciseId: 'e' })],
    ['workouts', () => service.getWeeklyVolume('v', 'o', range)],
    ['workouts', () => service.listRecords('v', 'o', page)],
    ['bodyWeight', () => service.getBodyWeight('v', 'o', range)],
    ['measurements', () => service.getMeasurement('v', 'o', { ...range, type: 'WAIST' })],
    ['nutrition', () => service.getFoodDay('v', 'o', day)],
    ['nutrition', () => service.getNutritionTargets('v', 'o', day)],
  ];

  it.each(calls)('checks %s before reading anything (%#)', async (category, call) => {
    assertCanView.mockRejectedValueOnce(new NotFoundError('Friend'));
    await expect(call()).rejects.toThrow(NotFoundError);
    expect(read).not.toHaveBeenCalled();
    expect(assertCanView).toHaveBeenCalledWith('v', 'o', category);

    await call();
    // The data read is the owner's, never the viewer's.
    expect(read.mock.calls[0]?.[0]).toBe('o');
  });

  it('removes notes and what targets were calculated from', async () => {
    read.mockResolvedValue({ id: 's', notes: 'private', templateId: 't' });
    await expect(service.getSession('v', 'o', 's')).resolves.toEqual({
      id: 's',
      notes: '',
      templateId: null,
    });
    const targets = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 60 };
    read.mockResolvedValue({ goal: { ...targets, weightKg: 83.2, bmrKcal: 1800 }, missing: [] });
    await expect(service.getNutritionTargets('v', 'o', day)).resolves.toEqual({ targets });
    read.mockResolvedValue({ goal: null, missing: ['GOAL'] });
    await expect(service.getNutritionTargets('v', 'o', day)).resolves.toEqual({ targets: null });
  });
});
