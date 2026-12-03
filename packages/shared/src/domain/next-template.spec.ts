import { describe, expect, it } from 'vitest';

import { pickNextTemplate } from './next-template.js';

const TODAY = '2026-12-03';
const pick = (usages: Record<string, string | null>) =>
  pickNextTemplate(
    Object.entries(usages).map(([id, lastDoneOn]) => ({ id, lastDoneOn })),
    TODAY,
  )?.id;

describe('pickNextTemplate', () => {
  it('takes the one done longest ago', () => {
    expect(pick({ push: '2026-11-30', pull: '2026-12-02', legs: '2026-11-27' })).toBe('legs');
  });

  it('starts a new program at its beginning', () => {
    expect(pick({ push: '2026-12-02', pull: null, legs: null })).toBe('pull');
  });

  it('skips templates of an old program, up to exactly 28 days', () => {
    expect(pick({ old: '2026-11-04', push: '2026-12-01' })).toBe('push');
    expect(pick({ old: '2026-11-05', push: '2026-12-01' })).toBe('old');
  });

  it('still suggests something after a long break', () => {
    expect(pick({ push: '2026-08-01', pull: '2026-08-03' })).toBe('pull');
  });

  it('has nothing to suggest without templates', () => {
    expect(pick({})).toBeUndefined();
  });
});
