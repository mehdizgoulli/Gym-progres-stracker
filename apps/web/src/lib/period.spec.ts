import { describe, expect, it } from 'vitest';

import { rangeOfWeeks } from './period';

describe('rangeOfWeeks', () => {
  it('starts on a Monday and includes the current week', () => {
    expect(rangeOfWeeks(4, '2026-12-03')).toEqual({ from: '2026-11-09', to: '2026-12-03' });
    expect(rangeOfWeeks(1, '2026-11-30')).toEqual({ from: '2026-11-30', to: '2026-11-30' });
  });
});
