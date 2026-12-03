/** The calendar date ("2026-12-02") it currently is in an IANA timezone. */
export function todayInTimezone(timezone: string, now: Date): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;

/** Calendar arithmetic in UTC, where every day has 24 hours. */
export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS;
}

/** The Monday of the week this date is in. */
export function startOfIsoWeek(isoDate: string): string {
  const daysSinceMonday = (new Date(`${isoDate}T00:00:00Z`).getUTCDay() + 6) % DAYS_PER_WEEK;
  return addDays(isoDate, -daysSinceMonday);
}

/** The Monday of every week that overlaps the range, oldest first. */
export function isoWeeksInRange(from: string, to: string): string[] {
  const first = startOfIsoWeek(from);
  const count = Math.floor(daysBetween(first, to) / DAYS_PER_WEEK) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, week) =>
    addDays(first, week * DAYS_PER_WEEK),
  );
}

export function dateParts(isoDate: string): { year: number; month: number; day: number } {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}
