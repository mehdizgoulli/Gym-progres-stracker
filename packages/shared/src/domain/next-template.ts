import { daysBetween } from './dates.js';

/** A template not used for this long belongs to an old program, so it no longer takes its turn. */
export const TEMPLATE_STALE_DAYS = 28;

export interface TemplateUsage {
  id: string;
  /** Null if no workout was logged with it. */
  lastDoneOn: string | null;
}

/**
 * Templates take turns: whichever was done longest ago is next. One that was never done comes first, in
 * the given order, so a new program starts at its beginning.
 */
export function pickNextTemplate<TUsage extends TemplateUsage>(
  templates: readonly TUsage[],
  today: string,
): TUsage | null {
  const neverDone = templates.find(({ lastDoneOn }) => lastDoneOn === null);
  if (neverDone) return neverDone;

  const oldestFirst = [...templates].sort((a, b) =>
    (a.lastDoneOn ?? '').localeCompare(b.lastDoneOn ?? ''),
  );
  const inRotation = oldestFirst.find(
    ({ lastDoneOn }) =>
      lastDoneOn !== null && daysBetween(lastDoneOn, today) <= TEMPLATE_STALE_DAYS,
  );
  // After a long break everything is stale: continue where the rotation stopped.
  return inRotation ?? oldestFirst.at(-1) ?? null;
}
