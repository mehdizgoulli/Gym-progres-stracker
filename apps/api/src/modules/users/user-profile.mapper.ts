import type { UserProfile } from '@gym/shared';

import { toIsoDate } from '../../common/dates/iso-date.js';
import type { Prisma } from '../../generated/prisma/client.js';

/** Explicit allowlist: passwordHash can never reach a response through this select. */
export const userProfileSelect = {
  id: true,
  email: true,
  displayName: true,
  sex: true,
  birthDate: true,
  heightCm: true,
  timezone: true,
  unitSystem: true,
  activityLevel: true,
  goal: true,
} satisfies Prisma.UserSelect;

export type UserProfileRow = Prisma.UserGetPayload<{ select: typeof userProfileSelect }>;

export function toUserProfile(row: UserProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    sex: row.sex,
    birthDate: row.birthDate && toIsoDate(row.birthDate),
    heightCm: row.heightCm?.toNumber() ?? null,
    timezone: row.timezone,
    unitSystem: row.unitSystem,
    activityLevel: row.activityLevel,
    goal: row.goal,
  };
}
