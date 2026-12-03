import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { computeRecordHistory } from './personal-records.js';
import type { ExerciseSession } from './personal-records.js';

const session = (sessionId: string, ...sets: [number, number][]): ExerciseSession => ({
  sessionId,
  sets: sets.map(([weightKg, reps], index) => ({ id: `${sessionId}${index}`, weightKg, reps })),
});
const improvements = (...sessions: ExerciseSession[]) =>
  computeRecordHistory(sessions).filter((record) => record.previousValue !== null);

describe('computeRecordHistory', () => {
  it('treats the first session as a baseline', () => {
    const history = computeRecordHistory([session('a', [100, 5])]);
    expect(history).toEqual([
      {
        sessionId: 'a',
        setId: 'a0',
        type: 'MAX_WEIGHT_AT_REPS',
        reps: 5,
        value: 100,
        previousValue: null,
      },
      {
        sessionId: 'a',
        setId: 'a0',
        type: 'BEST_E1RM',
        reps: null,
        value: 116.67,
        previousValue: null,
      },
      {
        sessionId: 'a',
        setId: null,
        type: 'BEST_SESSION_VOLUME',
        reps: null,
        value: 500,
        previousValue: null,
      },
    ]);
  });

  it('reports each kind of record with the value it beat', () => {
    expect(improvements(session('a', [100, 5]), session('b', [102.5, 5]))).toEqual([
      {
        sessionId: 'b',
        setId: 'b0',
        type: 'MAX_WEIGHT_AT_REPS',
        reps: 5,
        value: 102.5,
        previousValue: 100,
      },
      {
        sessionId: 'b',
        setId: 'b0',
        type: 'BEST_E1RM',
        reps: null,
        value: 119.58,
        previousValue: 116.67,
      },
      {
        sessionId: 'b',
        setId: null,
        type: 'BEST_SESSION_VOLUME',
        reps: null,
        value: 512.5,
        previousValue: 500,
      },
    ]);
  });

  it('does not count equalling a record', () => {
    expect(improvements(session('a', [100, 5]), session('b', [100, 5]))).toEqual([]);
  });

  it('reports only the best set of a session, the first one if tied', () => {
    const records = improvements(session('a', [80, 5]), session('b', [85, 5], [90, 5], [90, 5]));
    expect(records.filter((record) => record.type !== 'BEST_SESSION_VOLUME')).toMatchObject([
      { setId: 'b1', value: 90 },
      { setId: 'b1', value: 105 },
    ]);
  });

  it('tracks each rep count separately, from 1 to 12', () => {
    const records = improvements(
      session('a', [100, 5], [80, 12], [50, 13]),
      session('b', [60, 13]),
    );
    expect(records).toEqual([]);
  });

  it('ignores unweighted sets', () => {
    expect(computeRecordHistory([session('a', [0, 10]), session('b', [0, 12])])).toEqual([]);
  });

  it('gives the record back to the earlier session when a mistake is removed', () => {
    const [first, typo, third] = [
      session('a', [100, 5]),
      session('b', [1000, 5]),
      session('c', [105, 5]),
    ] as const;
    expect(improvements(first, typo, third).some((r) => r.sessionId === 'c')).toBe(false);
    expect(improvements(first, third).every((r) => r.sessionId === 'c')).toBe(true);
  });

  it('keeps every series strictly increasing, with previousValue linking each step', () => {
    const anySession = fc.array(
      fc.tuple(fc.integer({ min: 0, max: 300 }), fc.integer({ min: 1, max: 15 })),
      { minLength: 1, maxLength: 5 },
    );
    fc.assert(
      fc.property(fc.array(anySession, { maxLength: 8 }), (sessions) => {
        const history = computeRecordHistory(
          sessions.map((sets, index) => session(`s${index}-`, ...sets)),
        );
        const last = new Map<string, number>();
        for (const { type, reps, value, previousValue } of history) {
          const key = `${type}:${reps}`;
          expect(previousValue).toBe(last.get(key) ?? null);
          expect(value).toBeGreaterThan(previousValue ?? 0);
          last.set(key, value);
        }
      }),
    );
  });
});
