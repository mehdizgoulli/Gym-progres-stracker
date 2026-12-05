import { z } from 'zod';

import { bodyMetricTypeSchema } from './body-metric.js';
import { dateRangeFields, isValidRange, rangeError } from './progress.js';
import { emailSchema } from './user.js';

export const sharingCategorySchema = z.enum([
  'workouts',
  'bodyWeight',
  'measurements',
  'nutrition',
]);
export type SharingCategory = z.infer<typeof sharingCategorySchema>;

/** Applies to all friends alike. Everything is private until it is switched on. */
export const sharingSettingsSchema = z.object({
  workouts: z.boolean(),
  bodyWeight: z.boolean(),
  measurements: z.boolean(),
  nutrition: z.boolean(),
});
export type SharingSettings = z.infer<typeof sharingSettingsSchema>;

export const updateSharingSettingsSchema = sharingSettingsSchema.partial();
export type UpdateSharingSettingsInput = z.infer<typeof updateSharingSettingsSchema>;

export const friendSchema = z.object({
  userId: z.uuid(),
  displayName: z.string(),
  /** What this friend lets us see. */
  sharing: sharingSettingsSchema,
});
export type Friend = z.infer<typeof friendSchema>;

const friendRequestSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  displayName: z.string(),
  email: z.string(),
});
export type FriendRequest = z.infer<typeof friendRequestSchema>;

export const friendsOverviewSchema = z.object({
  friends: z.array(friendSchema),
  /** Waiting for our answer. */
  incoming: z.array(friendRequestSchema),
  /** Waiting for theirs. Their name is only shown once they accept. */
  outgoing: z.array(friendRequestSchema.omit({ displayName: true, userId: true })),
  /** People we blocked. */
  blocked: z.array(friendRequestSchema),
});
export type FriendsOverview = z.infer<typeof friendsOverviewSchema>;

export const sendFriendRequestSchema = z.object({ email: emailSchema });
export type SendFriendRequestInput = z.infer<typeof sendFriendRequestSchema>;

export const friendParamSchema = z.object({ friendId: z.uuid() });
export type FriendParam = z.infer<typeof friendParamSchema>;

export const friendSessionParamSchema = friendParamSchema.extend({ sessionId: z.uuid() });
export type FriendSessionParam = z.infer<typeof friendSessionParamSchema>;

/** Body weight is a category of its own, so it can never be asked for as a measurement. */
export const measurementTypeSchema = bodyMetricTypeSchema.exclude(['BODY_WEIGHT']);
export type MeasurementType = z.infer<typeof measurementTypeSchema>;

export const friendMeasurementQuerySchema = z
  .object({ ...dateRangeFields, type: measurementTypeSchema })
  .refine(isValidRange, rangeError);
export type FriendMeasurementQuery = z.infer<typeof friendMeasurementQuerySchema>;

/** The targets alone: the numbers they come from would reveal body weight. */
export const friendNutritionTargetsSchema = z.object({
  targets: z
    .object({
      calories: z.number(),
      proteinG: z.number(),
      carbsG: z.number(),
      fatG: z.number(),
    })
    .nullable(),
});
export type FriendNutritionTargets = z.infer<typeof friendNutritionTargetsSchema>;

/** Workouts this week of ourselves and of the friends who share their workouts, most first. */
export const friendRankingSchema = z.object({
  weekStart: z.iso.date(),
  entries: z.array(
    z.object({
      userId: z.uuid(),
      displayName: z.string(),
      workoutCount: z.number().int(),
      isMe: z.boolean(),
    }),
  ),
});
export type FriendRanking = z.infer<typeof friendRankingSchema>;
