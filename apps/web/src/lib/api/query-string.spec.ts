import { describe, expect, it } from 'vitest';

import { toQueryString } from './query-string';

describe('toQueryString', () => {
  it('encodes values and skips empty ones', () => {
    expect(toQueryString({ search: 'a&b %', limit: 20, cursor: undefined, group: '' })).toBe(
      '?search=a%26b+%25&limit=20',
    );
    expect(toQueryString({ cursor: undefined })).toBe('');
  });
});
