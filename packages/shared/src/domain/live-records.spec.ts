import { describe, expect, it } from 'vitest';

import { liveRecord, withSet } from './live-records.js';

const bests = { e1rmKg: 93.33, weightByReps: { '5': 80, '8': 70 } };

describe('liveRecord', () => {
  it('celebrates a better estimated 1RM first', () => {
    expect(liveRecord({ weightKg: 82.5, reps: 5 }, bests)).toEqual({
      kind: 'E1RM',
      value: 96.25,
      previousValue: 93.33,
    });
  });

  it('also counts more weight for a number of reps', () => {
    expect(liveRecord({ weightKg: 72.5, reps: 8 }, bests)).toEqual({
      kind: 'WEIGHT_AT_REPS',
      value: 72.5,
      previousValue: 70,
    });
  });

  it('does not celebrate equal values, first values, or sets without an estimate', () => {
    expect(liveRecord({ weightKg: 80, reps: 5 }, bests)).toBeNull();
    expect(liveRecord({ weightKg: 50, reps: 3 }, { e1rmKg: null, weightByReps: {} })).toBeNull();
    expect(liveRecord({ weightKg: 60, reps: 15 }, bests)).toBeNull();
  });

  it('does not celebrate the same set twice', () => {
    const set = { weightKg: 82.5, reps: 5 };
    expect(liveRecord(set, withSet(set, bests))).toBeNull();
    expect(withSet({ weightKg: 0, reps: 10 }, bests)).toEqual(bests);
  });
});
