import { describe, expect, it } from 'vitest';

import { problemDetailsSchema } from './problem.js';

describe('problemDetailsSchema', () => {
  it('accepts a minimal RFC 7807 body', () => {
    const body = { type: 'about:blank', title: 'Not Found', status: 404 };
    expect(problemDetailsSchema.parse(body)).toEqual(body);
  });

  it('accepts field-level validation errors and a request id', () => {
    const body = {
      type: 'about:blank',
      title: 'Validation Failed',
      status: 400,
      requestId: 'abc-12345678',
      errors: [{ path: 'sets.0.reps', message: 'Too big' }],
    };
    expect(problemDetailsSchema.parse(body)).toEqual(body);
  });

  it('rejects a body without a status', () => {
    expect(problemDetailsSchema.safeParse({ type: 'about:blank', title: 'x' }).success).toBe(false);
  });
});
