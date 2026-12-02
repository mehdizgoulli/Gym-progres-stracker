export const LOGIN_FAILURE_WINDOW_MS = 15 * 60_000;
const FREE_ATTEMPTS = 5;
const BASE_DELAY_SECONDS = 2;
/** Capped low on purpose: an attacker must not be able to lock a friend out for long. */
const MAX_DELAY_SECONDS = 60;

/** Seconds left before another login attempt is allowed for an account; 0 means allowed now. */
export function loginRetryAfterSeconds(
  recentFailures: number,
  lastFailureAt: Date | null,
  now: Date,
): number {
  if (lastFailureAt === null || recentFailures < FREE_ATTEMPTS) return 0;
  const delay = Math.min(
    BASE_DELAY_SECONDS * 2 ** (recentFailures - FREE_ATTEMPTS),
    MAX_DELAY_SECONDS,
  );
  const elapsed = (now.getTime() - lastFailureAt.getTime()) / 1000;
  return Math.max(0, Math.ceil(delay - elapsed));
}
