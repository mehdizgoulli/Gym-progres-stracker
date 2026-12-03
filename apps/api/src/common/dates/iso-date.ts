const ISO_DATE_LENGTH = 10;

/** Prisma maps a DATE column to midnight UTC; these are the only conversions we use. */
export function fromIsoDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, ISO_DATE_LENGTH);
}
