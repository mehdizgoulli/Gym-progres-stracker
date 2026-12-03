import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { nutrientsForPortion, sumNutrients } from './food.js';
import type { Nutrients } from './food.js';

const oats: Nutrients = { kcal: 372, proteinG: 13.5, carbsG: 58.7, fatG: 7 };
const unlabelled: Nutrients = { kcal: 100, proteinG: null, carbsG: 20, fatG: null };

describe('nutrientsForPortion', () => {
  it('scales from 100 g and keeps unknown values unknown', () => {
    expect(nutrientsForPortion(oats, 80)).toEqual({
      kcal: 297.6,
      proteinG: 10.8,
      carbsG: 47,
      fatG: 5.6,
    });
    expect(nutrientsForPortion(unlabelled, 50)).toEqual({
      kcal: 50,
      proteinG: null,
      carbsG: 10,
      fatG: null,
    });
  });

  it.each([0, -1, Number.NaN, Infinity])('throws for %s g', (grams) => {
    expect(() => nutrientsForPortion(oats, grams)).toThrow(RangeError);
  });
});

describe('sumNutrients', () => {
  it('adds up and names what is incomplete', () => {
    expect(sumNutrients([oats, oats])).toEqual({
      kcal: 744,
      proteinG: 27,
      carbsG: 117.4,
      fatG: 14,
      incomplete: [],
    });
    expect(sumNutrients([oats, unlabelled])).toMatchObject({
      kcal: 472,
      proteinG: 13.5,
      incomplete: ['proteinG', 'fatG'],
    });
    expect(sumNutrients([])).toEqual({ kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, incomplete: [] });
  });

  it('does not depend on the order and has no floating point noise', () => {
    const tenths = fc.integer({ min: 0, max: 9000 }).map((value) => value / 10);
    const portion = fc.record({ kcal: tenths, proteinG: tenths, carbsG: tenths, fatG: tenths });
    fc.assert(
      fc.property(fc.array(portion, { maxLength: 40 }), (portions) => {
        const total = sumNutrients(portions);
        expect(sumNutrients([...portions].reverse())).toEqual(total);
        expect(Number(total.kcal.toFixed(1))).toBe(total.kcal);
      }),
    );
  });
});
