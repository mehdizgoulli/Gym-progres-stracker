import { z } from 'zod';

import { logDateSchema, paginationQuerySchema } from './common.js';
import { dateRangeFields, isValidRange, rangeError } from './progress.js';

/** BODY_WEIGHT is in kilograms, every other type is a circumference in centimetres. */
export const bodyMetricTypeSchema = z.enum([
  'BODY_WEIGHT',
  'WAIST',
  'CHEST',
  'HIPS',
  'SHOULDERS',
  'NECK',
  'UPPER_ARM',
  'FOREARM',
  'THIGH',
  'CALF',
]);
export type BodyMetricType = z.infer<typeof bodyMetricTypeSchema>;

export const BODY_WEIGHT_KG_MIN = 25;
export const BODY_WEIGHT_KG_MAX = 350;
export const CIRCUMFERENCE_CM_MIN = 10;
export const CIRCUMFERENCE_CM_MAX = 250;

const weightError = `Enter a weight from ${BODY_WEIGHT_KG_MIN} to ${BODY_WEIGHT_KG_MAX} kg`;
const circumferenceError = `Enter a length from ${CIRCUMFERENCE_CM_MIN} to ${CIRCUMFERENCE_CM_MAX} cm`;

const bodyWeightSchema = z
  .number({ error: weightError })
  .min(BODY_WEIGHT_KG_MIN, { error: weightError })
  .max(BODY_WEIGHT_KG_MAX, { error: weightError })
  .multipleOf(0.01, { error: 'Use at most two decimals' });

const circumferenceSchema = z
  .number({ error: circumferenceError })
  .min(CIRCUMFERENCE_CM_MIN, { error: circumferenceError })
  .max(CIRCUMFERENCE_CM_MAX, { error: circumferenceError })
  .multipleOf(0.1, { error: 'Use at most one decimal' });

export function bodyMetricValueSchema(type: BodyMetricType) {
  return type === 'BODY_WEIGHT' ? bodyWeightSchema : circumferenceSchema;
}

const bodyMetricInputSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('BODY_WEIGHT'), value: bodyWeightSchema }),
  z.object({ type: bodyMetricTypeSchema.exclude(['BODY_WEIGHT']), value: circumferenceSchema }),
]);

/** One value per type and day: saving a day again corrects it. */
export const saveBodyMetricsSchema = z.object({
  date: logDateSchema,
  metrics: z
    .array(bodyMetricInputSchema)
    .min(1, { error: 'Enter at least one value' })
    .max(bodyMetricTypeSchema.options.length)
    .refine((items) => new Set(items.map((item) => item.type)).size === items.length, {
      error: 'Each measurement can only be given once',
    }),
});
export type SaveBodyMetricsInput = z.infer<typeof saveBodyMetricsSchema>;

export const bodyMetricSchema = z.object({
  id: z.uuid(),
  type: bodyMetricTypeSchema,
  date: z.iso.date(),
  value: z.number(),
});
export type BodyMetric = z.infer<typeof bodyMetricSchema>;

export const bodyMetricListQuerySchema = paginationQuerySchema.extend({
  type: bodyMetricTypeSchema,
});
export type BodyMetricListQuery = z.infer<typeof bodyMetricListQuerySchema>;

export const bodyMetricTrendQuerySchema = z
  .object({ ...dateRangeFields, type: bodyMetricTypeSchema })
  .refine(isValidRange, rangeError);
export type BodyMetricTrendQuery = z.infer<typeof bodyMetricTrendQuerySchema>;

export const bodyMetricTrendSchema = z.array(
  z.object({
    date: z.iso.date(),
    value: z.number(),
    /** Of the days logged in the week that ends on this one. */
    average: z.number(),
  }),
);
export type BodyMetricTrend = z.infer<typeof bodyMetricTrendSchema>;
