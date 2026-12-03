import { z } from 'zod';

export const sexSchema = z.enum(['MALE', 'FEMALE']);
export type Sex = z.infer<typeof sexSchema>;

export const unitSystemSchema = z.enum(['METRIC', 'IMPERIAL']);
export type UnitSystem = z.infer<typeof unitSystemSchema>;

export const activityLevelSchema = z.enum([
  'SEDENTARY',
  'LIGHT',
  'MODERATE',
  'VERY_ACTIVE',
  'EXTRA_ACTIVE',
]);
export type ActivityLevel = z.infer<typeof activityLevelSchema>;

/** Ordered from losing fastest to gaining fastest. */
export const nutritionGoalTypeSchema = z.enum(['CUT', 'MILD_CUT', 'MAINTAIN', 'LEAN_BULK', 'BULK']);
export type NutritionGoalType = z.infer<typeof nutritionGoalTypeSchema>;

export const DISPLAY_NAME_MAX_LENGTH = 50;
export const HEIGHT_CM_MIN = 100;
export const HEIGHT_CM_MAX = 250;
const EMAIL_MAX_LENGTH = 254;
const TIMEZONE_MAX_LENGTH = 64;
const EARLIEST_BIRTH_DATE = '1900-01-01';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX_LENGTH)
  .pipe(z.email({ error: 'Enter a valid email address' }));

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Enter a display name' })
  .max(DISPLAY_NAME_MAX_LENGTH, { error: `Use at most ${DISPLAY_NAME_MAX_LENGTH} characters` })
  .regex(/^\P{Cc}+$/u, { error: 'Must not contain control characters' });

/** IANA names only ("Africa/Tunis"); fixed offsets would be wrong across DST changes. */
export const timezoneSchema = z
  .string()
  .max(TIMEZONE_MAX_LENGTH)
  .refine(isIanaTimezone, { error: 'Unknown timezone' });

export const birthDateSchema = z.iso
  .date()
  .refine((date) => date >= EARLIEST_BIRTH_DATE && date <= new Date().toISOString().slice(0, 10), {
    error: 'Birth date is out of range',
  });

export const heightCmSchema = z.number().min(HEIGHT_CM_MIN).max(HEIGHT_CM_MAX).multipleOf(0.1);

export const userProfileSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  displayName: z.string(),
  sex: sexSchema.nullable(),
  birthDate: z.iso.date().nullable(),
  heightCm: z.number().nullable(),
  timezone: z.string(),
  unitSystem: unitSystemSchema,
  activityLevel: activityLevelSchema.nullable(),
  goal: nutritionGoalTypeSchema.nullable(),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

/** Omitted fields are left unchanged; `null` clears an optional field. */
export const updateProfileSchema = z.object({
  displayName: displayNameSchema.optional(),
  sex: sexSchema.nullable().optional(),
  birthDate: birthDateSchema.nullable().optional(),
  heightCm: heightCmSchema.nullable().optional(),
  timezone: timezoneSchema.optional(),
  unitSystem: unitSystemSchema.optional(),
  activityLevel: activityLevelSchema.nullable().optional(),
  goal: nutritionGoalTypeSchema.nullable().optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

function isIanaTimezone(value: string): boolean {
  if (!/^[A-Za-z]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
