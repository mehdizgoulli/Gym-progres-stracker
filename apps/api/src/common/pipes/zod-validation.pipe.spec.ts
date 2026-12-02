import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ValidationError } from '../errors/domain-errors.js';

import { ZodValidationPipe } from './zod-validation.pipe.js';

const schema = z.object({ name: z.string().max(5) });

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(schema);

  it('returns parsed data with unknown keys stripped', () => {
    expect(pipe.transform({ name: 'Bob', userId: 'attacker' })).toEqual({ name: 'Bob' });
  });

  it('throws a ValidationError listing each failing path', () => {
    try {
      pipe.transform({ name: 'too long name' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).errors).toEqual([
        { path: 'name', message: expect.any(String) as string },
      ]);
    }
  });
});
