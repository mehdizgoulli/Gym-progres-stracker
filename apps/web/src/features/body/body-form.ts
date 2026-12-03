import { bodyMetricTypeSchema, bodyMetricValueSchema, logDateSchema } from '@gym/shared';
import type { BodyMetricType, SaveBodyMetricsInput } from '@gym/shared';
import { z } from 'zod';

/** Null means left empty, NaN text that is not a number. */
export type MetricFields = Record<BodyMetricType, number | null>;

export interface BodyFields {
  date: string;
  values: MetricFields;
}

export const emptyMetricFields = (): MetricFields => ({
  BODY_WEIGHT: null,
  WAIST: null,
  CHEST: null,
  HIPS: null,
  SHOULDERS: null,
  NECK: null,
  UPPER_ARM: null,
  FOREARM: null,
  THIGH: null,
  CALF: null,
});

/** Empty fields are fine, as long as there is at least one value. */
export const bodyFormSchema = z.object({
  date: logDateSchema,
  values: z
    .custom<MetricFields>()
    .superRefine((values, context) => {
      for (const type of bodyMetricTypeSchema.options) {
        if (values[type] === null) continue;
        const result = bodyMetricValueSchema(type).safeParse(values[type]);
        result.error?.issues.forEach(({ message }) => {
          context.addIssue({ code: 'custom', path: [type], message });
        });
      }
    })
    .refine((values) => Object.values(values).some((value) => value !== null), {
      error: 'Enter at least one value',
      // react-hook-form keeps errors of a whole group under `root`.
      path: ['root'],
    }),
});

/** Expects validated fields. */
export function toBodyInput({ date, values }: BodyFields): SaveBodyMetricsInput {
  return {
    date,
    metrics: bodyMetricTypeSchema.options.flatMap((type) => {
      const value = values[type];
      return value === null ? [] : [{ type, value }];
    }),
  };
}
