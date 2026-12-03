import { describe, expect, it } from 'vitest';

import { sessionHref } from '../session-href';

import { ownerPath } from './owner-path';

describe('paths of our own and of a friend’s data', () => {
  it('keeps ours and prefixes a friend’s', () => {
    expect(ownerPath('/food-log?date=2026-12-03', undefined)).toBe('/food-log?date=2026-12-03');
    expect(ownerPath('/food-log?date=2026-12-03', 'f1')).toBe(
      '/friends/f1/food-log?date=2026-12-03',
    );
    expect(ownerPath('/progress/records', '../users')).toBe('/friends/..%2Fusers/progress/records');
  });

  it('links to the right workout page', () => {
    expect(sessionHref('s1', undefined)).toBe('/workouts/sessions/s1');
    expect(sessionHref('s1', 'f1')).toBe('/friends/f1/workouts/s1');
  });
});
