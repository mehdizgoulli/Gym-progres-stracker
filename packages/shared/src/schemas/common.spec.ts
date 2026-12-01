import { describe, expect, it } from 'vitest';

import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  idParamSchema,
  paginationQuerySchema,
} from './common.js';

describe('paginationQuerySchema', () => {
  it('applies the default limit when none is given', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ limit: DEFAULT_PAGE_LIMIT });
  });

  it('coerces a numeric string limit', () => {
    expect(paginationQuerySchema.parse({ limit: '10' }).limit).toBe(10);
  });

  it.each([0, -1, MAX_PAGE_LIMIT + 1, 1.5])('rejects limit %s', (limit) => {
    expect(paginationQuerySchema.safeParse({ limit }).success).toBe(false);
  });

  it('strips unknown keys', () => {
    expect(paginationQuerySchema.parse({ limit: 5, userId: 'x' })).toEqual({ limit: 5 });
  });
});

describe('idParamSchema', () => {
  it('accepts a UUID v7', () => {
    const id = '01936f0e-8c2b-7a3e-9c4d-5e6f7a8b9c0d';
    expect(idParamSchema.parse({ id })).toEqual({ id });
  });

  it('rejects a non-UUID id', () => {
    expect(idParamSchema.safeParse({ id: '1 OR 1=1' }).success).toBe(false);
  });
});
