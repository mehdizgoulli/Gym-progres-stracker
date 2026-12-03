import type { Page, PaginationQuery } from '@gym/shared';

/** Prisma arguments for a page: one extra row tells us whether another page exists. */
export function pageArgs({ cursor, limit }: PaginationQuery) {
  return {
    take: limit + 1,
    ...(cursor === undefined ? {} : { cursor: { id: cursor }, skip: 1 }),
  };
}

export function toPage<T extends { id: string }>(rows: T[], limit: number): Page<T> {
  const items = rows.slice(0, limit);
  return { items, nextCursor: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
}
