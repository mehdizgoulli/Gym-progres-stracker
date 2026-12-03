/** Prisma parameterizes `contains` but leaves LIKE wildcards active. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
