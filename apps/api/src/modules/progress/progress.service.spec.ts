import { describe, expect, it, vi } from 'vitest';

import type { ProgressRepository } from './progress.repository.js';
import { ProgressService } from './progress.service.js';

const repo = {
  findTrainedExercises: vi.fn(),
  findDailyBestWeights: vi.fn(),
  findWeeklyVolume: vi.fn(),
  listRecords: vi.fn(),
};
const service = new ProgressService(repo as unknown as ProgressRepository);

describe('ProgressService', () => {
  it('keeps the best e1RM of each day', async () => {
    repo.findDailyBestWeights.mockResolvedValue([
      { date: '2026-11-02', reps: 5, weightKg: 100 },
      { date: '2026-11-02', reps: 10, weightKg: 90 },
      { date: '2026-11-09', reps: 1, weightKg: 110 },
    ]);
    const query = { exerciseId: 'e', from: '2026-11-01', to: '2026-11-30' };
    await expect(service.getStrengthTrend('u', query)).resolves.toEqual([
      { date: '2026-11-02', e1rmKg: 120 },
      { date: '2026-11-09', e1rmKg: 110 },
    ]);
  });

  it('asks for whole weeks and fills in the empty ones', async () => {
    repo.findWeeklyVolume.mockResolvedValue([
      { weekStart: '2026-11-09', muscleGroup: 'CHEST', volumeKg: 0.1 },
      { weekStart: '2026-11-09', muscleGroup: 'BACK', volumeKg: 0.2 },
    ]);
    const weeks = await service.getWeeklyVolume('u', { from: '2026-11-04', to: '2026-11-11' });
    expect(repo.findWeeklyVolume).toHaveBeenCalledWith('u', {
      from: '2026-11-02',
      to: '2026-11-15',
    });
    expect(weeks).toEqual([
      { weekStart: '2026-11-02', totalKg: 0, byMuscleGroup: {} },
      { weekStart: '2026-11-09', totalKg: 0.3, byMuscleGroup: { CHEST: 0.1, BACK: 0.2 } },
    ]);
  });

  it('scopes lists to the user', async () => {
    repo.findTrainedExercises.mockResolvedValue([]);
    repo.listRecords.mockResolvedValue([]);
    await service.getTrainedExercises('u');
    await expect(service.listRecords('u', { limit: 5 })).resolves.toEqual({
      items: [],
      nextCursor: null,
    });
    expect(repo.findTrainedExercises).toHaveBeenCalledWith('u');
    expect(repo.listRecords).toHaveBeenCalledWith('u', { limit: 5 });
  });
});
