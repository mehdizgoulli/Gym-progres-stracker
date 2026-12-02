import { z } from 'zod';

export const healthStatusSchema = z.enum(['ok', 'error']);

export const healthResponseSchema = z.object({
  status: healthStatusSchema,
  checks: z.record(z.string(), healthStatusSchema).optional(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
