import { describe, expect, it } from 'vitest';

import { createFoodLogSchema } from './food-log.js';
import { foodInputSchema, importFoodSchema, offSearchQuerySchema } from './food.js';

const per100g = { kcal: 372, proteinG: 13.5, carbsG: 58.7, fatG: 7 };
const food = (changes: object = {}, values: object = {}) => ({
  name: ' Oats ',
  brand: 'Brand',
  per100g: { ...per100g, ...values },
  ...changes,
});
const accepts = (input: unknown) => foodInputSchema.safeParse(input).success;

describe('foodInputSchema', () => {
  it('cleans up names, empty brands and unknown keys', () => {
    expect(foodInputSchema.parse(food({ brand: ' ', createdById: 'x' }))).toEqual({
      name: 'Oats',
      brand: null,
      per100g,
    });
  });

  it.each([
    [{ kcal: 0 }, true],
    [{ kcal: 900 }, true],
    [{ kcal: 901 }, false],
    [{ kcal: null }, false],
    [{ kcal: -1 }, false],
    [{ proteinG: null, carbsG: null, fatG: null }, true],
    [{ fatG: 101 }, false],
    [{ proteinG: 50, carbsG: 50, fatG: 5 }, true],
    [{ proteinG: 50, carbsG: 50, fatG: 6 }, false],
  ])('per 100 g %j valid: %s', (values, valid) => {
    expect(accepts(food({}, values))).toBe(valid);
  });

  it('limits text', () => {
    expect(accepts(food({ name: '' }))).toBe(false);
    expect(accepts(food({ name: 'x'.repeat(151) }))).toBe(false);
    expect(accepts(food({ name: 'a\u0000b' }))).toBe(false);
    expect(accepts(food({ brand: 'x'.repeat(101) }))).toBe(false);
  });
});

describe('Open Food Facts input', () => {
  it.each([
    ['3017620422003', true],
    ['../../etc/passwd', false],
    ['123?x=1', false],
    ['', false],
    ['1'.repeat(25), false],
  ])('barcode %j valid: %s', (code, valid) => {
    expect(importFoodSchema.safeParse({ code }).success).toBe(valid);
  });

  it('needs at least two characters to search', () => {
    expect(offSearchQuerySchema.safeParse({ search: ' a ' }).success).toBe(false);
    expect(offSearchQuerySchema.parse({ search: ' riz ' })).toEqual({ search: 'riz' });
  });
});

describe('createFoodLogSchema', () => {
  const foodId = '01936f0e-8c2b-7a3e-9c4d-000000000001';
  const withGrams = (grams: unknown) =>
    createFoodLogSchema.safeParse({
      date: '2026-12-03',
      mealType: 'LUNCH',
      items: [{ foodId, grams }],
    }).success;

  it.each([
    [0.1, true],
    [5000, true],
    [62.5, true],
    [0, false],
    [5000.1, false],
    [62.55, false],
    [Number.NaN, false],
  ])('%s g valid: %s', (grams, valid) => {
    expect(withGrams(grams)).toBe(valid);
  });

  it('allows the same food twice, but not an empty or unknown meal', () => {
    const items = [1, 2].map(() => ({ foodId, grams: 100 }));
    const base = { date: '2026-12-03', mealType: 'SNACK', items };
    expect(createFoodLogSchema.safeParse(base).success).toBe(true);
    expect(createFoodLogSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(createFoodLogSchema.safeParse({ ...base, mealType: 'BRUNCH' }).success).toBe(false);
  });
});
