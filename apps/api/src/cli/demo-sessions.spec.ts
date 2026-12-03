import { setInputSchema } from '@gym/shared';
import { describe, expect, it } from 'vitest';

import { generateDemoSessions } from './demo-sessions.js';

describe('generateDemoSessions', () => {
  const sessions = generateDemoSessions('2026-12-03', 16);

  it('ends today, in order, with a training break', () => {
    const dates = sessions.map((session) => session.date);
    expect(dates).toEqual([...dates].sort());
    expect(dates.at(-1)).toBe('2026-12-02');
    // 16 weeks minus the break, minus this week's leg day, which is still to come.
    expect(sessions).toHaveLength(15 * 3 - 1);
  });

  it('only contains sets the API would accept', () => {
    for (const set of sessions.flatMap((s) => s.exercises.flatMap((e) => e.sets))) {
      expect(setInputSchema.safeParse(set).success).toBe(true);
    }
  });
});
