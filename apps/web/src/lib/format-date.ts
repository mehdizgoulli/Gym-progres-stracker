const FORMAT = new Intl.DateTimeFormat('en', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  // Calendar dates have no timezone; UTC keeps them from shifting by a day.
  timeZone: 'UTC',
});

/** "2026-11-08" → "Sun, Nov 8, 2026" */
export function formatDate(isoDate: string): string {
  return FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}

const SHORT_FORMAT = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** "2026-11-08" → "Nov 8", for chart axes */
export function formatShortDate(isoDate: string): string {
  return SHORT_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}
