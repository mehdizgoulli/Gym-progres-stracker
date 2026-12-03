import { z } from 'zod';

export const MAX_PAGE_LIMIT = 100;
export const DEFAULT_PAGE_LIMIT = 20;

export const idParamSchema = z.object({
  id: z.uuid(),
});
export type IdParam = z.infer<typeof idParamSchema>;

export const paginationQuerySchema = z.object({
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export interface Page<T> {
  items: T[];
  /** Pass as `cursor` to get the next page; null on the last one. */
  nextCursor: string | null;
}

export function pageSchema<TItem extends z.ZodType>(item: TItem) {
  return z.object({ items: z.array(item), nextCursor: z.uuid().nullable() });
}

const EARLIEST_LOG_DATE = '2000-01-01';

/** Day of a workout, a measurement or a meal. The API additionally rejects dates that are in the future in the user's timezone. */
export const logDateSchema = z.iso
  .date({ error: 'Enter a date' })
  .refine((date) => date >= EARLIEST_LOG_DATE, { error: 'This date is too far in the past' });
