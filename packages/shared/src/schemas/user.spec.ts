import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { updateProfileSchema } from './user.js';

const accepts = (input: unknown) => updateProfileSchema.safeParse(input).success;

describe('updateProfileSchema', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['Africa/Tunis', 'Europe/Berlin', 'UTC'])('accepts timezone %s', (timezone) => {
    expect(accepts({ timezone })).toBe(true);
  });

  it.each(['Mars/Base', '+01:00', ''])('rejects timezone %j', (timezone) => {
    expect(accepts({ timezone })).toBe(false);
  });

  it.each([
    ['1900-01-01', true],
    ['2026-12-02', true],
    ['2026-12-03', false],
    ['1899-12-31', false],
    ['2001-02-30', false],
  ])('birth date %s valid: %s', (birthDate, valid) => {
    expect(accepts({ birthDate })).toBe(valid);
  });

  it.each([
    [100, true],
    [180.5, true],
    [250, true],
    [99.9, false],
    [250.1, false],
    [180.55, false],
  ])('height %s cm valid: %s', (heightCm, valid) => {
    expect(accepts({ heightCm })).toBe(valid);
  });

  it('rejects control characters in the display name', () => {
    expect(accepts({ displayName: 'Sam\u0000' })).toBe(false);
  });

  it('allows clearing optional fields with null but not required ones', () => {
    expect(accepts({ sex: null, birthDate: null, heightCm: null })).toBe(true);
    expect(accepts({ displayName: null })).toBe(false);
  });
});
