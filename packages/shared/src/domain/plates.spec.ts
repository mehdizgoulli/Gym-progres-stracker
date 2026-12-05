import { describe, expect, it } from 'vitest';

import { PLATE_SETS, platesFor, platesPerSide, usesBarbell } from './plates.js';

describe('platesPerSide', () => {
  it.each([
    [20, []],
    [60, [20]],
    [82.5, [25, 5, 1.25]],
    [142.5, [25, 25, 10, 1.25]],
  ])('%d kg needs %j on each side', (total, perSide) => {
    expect(platesPerSide(total, PLATE_SETS.METRIC)).toEqual({ perSide, missingPerSide: 0 });
  });

  it('says what cannot be loaded', () => {
    expect(platesPerSide(81, PLATE_SETS.METRIC)).toEqual({ perSide: [25, 5], missingPerSide: 0.5 });
    expect(platesPerSide(15, PLATE_SETS.METRIC)).toEqual({ perSide: [], missingPerSide: 0 });
  });

  it('uses pound plates for pounds, also after the trip through kilograms', () => {
    // 225 lb and 185 lb, as stored in kilograms.
    expect(platesFor(102.06, 'IMPERIAL')).toEqual({ perSide: [45, 45], missingPerSide: 0 });
    expect(platesFor(83.91, 'IMPERIAL')).toEqual({ perSide: [45, 25], missingPerSide: 0 });
  });
});

it.each([
  ['Barbell bench press', true],
  ['Romanian deadlift', true],
  ['Dumbbell row', false],
  ['T-bar row', false],
])('%s uses a barbell: %s', (name, expected) => {
  expect(usesBarbell(name)).toBe(expected);
});
