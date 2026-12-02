import { describe, expect, it } from 'vitest';

import { loginRetryAfterSeconds } from './login-backoff.js';

const now = new Date('2026-12-02T12:00:00Z');
const secondsAgo = (seconds: number) => new Date(now.getTime() - seconds * 1000);

describe('loginRetryAfterSeconds', () => {
  it.each([
    { failures: 0, last: null, expected: 0 },
    { failures: 4, last: secondsAgo(0), expected: 0 },
    { failures: 5, last: secondsAgo(0), expected: 2 },
    { failures: 6, last: secondsAgo(0), expected: 4 },
    { failures: 8, last: secondsAgo(6), expected: 10 },
    { failures: 8, last: secondsAgo(16), expected: 0 },
    { failures: 500, last: secondsAgo(0), expected: 60 },
  ])('$failures failures → wait $expected s', ({ failures, last, expected }) => {
    expect(loginRetryAfterSeconds(failures, last, now)).toBe(expected);
  });
});
