import { describe, expect, it } from 'vitest';

import { createExerciseSchema, exerciseListQuerySchema, updateExerciseSchema } from './exercise.js';

const valid = { name: ' Cable row ', muscleGroup: 'BACK', loadType: 'EXTERNAL' };

describe('exercise schemas', () => {
  it('trims the name and strips ownership fields', () => {
    expect(createExerciseSchema.parse({ ...valid, ownerId: 'x', isCustom: false })).toEqual({
      ...valid,
      name: 'Cable row',
    });
  });

  it.each([
    { name: '  ' },
    { name: 'x'.repeat(81) },
    { name: 'a\u0000b' },
    { muscleGroup: 'NECK' },
  ])('rejects %j', (change) => {
    expect(createExerciseSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });

  it('allows partial updates', () => {
    expect(updateExerciseSchema.parse({ name: 'Row' })).toEqual({ name: 'Row' });
  });

  it('parses list filters with pagination defaults', () => {
    expect(exerciseListQuerySchema.parse({ search: ' row ', muscleGroup: 'BACK' })).toEqual({
      search: 'row',
      muscleGroup: 'BACK',
      limit: 20,
    });
  });
});
