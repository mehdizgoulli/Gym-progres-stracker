import { expect, it } from 'vitest';

import { describeDaysAgo } from './days-ago';

it.each([
  ['2026-12-03', 'today'],
  ['2026-12-02', 'yesterday'],
  ['2026-11-30', '3 days ago'],
])('%s is %s', (date, expected) => {
  expect(describeDaysAgo(date, '2026-12-03')).toBe(expected);
});
