import { describe, expect, it } from 'vitest';

import { HEIGHT_CM_MAX, HEIGHT_CM_MIN } from '../schemas/user.js';

import { cmToInches, inchesToCm } from './units.js';

describe('length conversion', () => {
  it.each([
    [180, 70.9],
    [168.5, 66.3],
    [254, 100],
  ])('%s cm is %s in', (cm, inches) => {
    expect(cmToInches(cm)).toBe(inches);
  });

  it('converts inches to cm', () => {
    expect(inchesToCm(70)).toBe(177.8);
  });

  it('round-trips every valid height within display precision', () => {
    for (let cm = HEIGHT_CM_MIN; cm <= HEIGHT_CM_MAX; cm += 1) {
      expect(Math.abs(inchesToCm(cmToInches(cm)) - cm)).toBeLessThanOrEqual(0.2);
    }
  });

  it.each([-1, Number.NaN, Infinity])('throws on %s', (value) => {
    expect(() => cmToInches(value)).toThrow(RangeError);
    expect(() => inchesToCm(value)).toThrow(RangeError);
  });
});
