import { describe, expect, it } from 'vitest';

import { HEIGHT_CM_MAX, HEIGHT_CM_MIN } from '../schemas/user.js';

import { cmToInches, inchesToCm, kgToLb, lbToKg } from './units.js';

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

describe('weight conversion', () => {
  it.each([
    [45, 20.41],
    [135, 61.23],
    [132.5, 60.1],
    [0, 0],
  ])('%s lb is %s kg', (lb, kg) => {
    expect(lbToKg(lb)).toBe(kg);
  });

  it('gives back exactly what was typed, for every half pound up to 1000', () => {
    for (let lb = 0; lb <= 1000; lb += 0.5) expect(kgToLb(lbToKg(lb))).toBe(lb);
  });

  it('throws on invalid weights', () => {
    expect(() => kgToLb(-1)).toThrow(RangeError);
    expect(() => lbToKg(Number.NaN)).toThrow(RangeError);
  });
});
