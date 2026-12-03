import { describe, expect, it } from 'vitest';

import {
  friendMeasurementQuerySchema,
  sendFriendRequestSchema,
  updateSharingSettingsSchema,
} from './friend.js';

describe('friend schemas', () => {
  it('never accepts body weight as a measurement', () => {
    const range = { from: '2026-11-01', to: '2026-11-30' };
    expect(friendMeasurementQuerySchema.safeParse({ ...range, type: 'WAIST' }).success).toBe(true);
    expect(friendMeasurementQuerySchema.safeParse({ ...range, type: 'BODY_WEIGHT' }).success).toBe(
      false,
    );
  });

  it('normalizes emails', () => {
    expect(sendFriendRequestSchema.parse({ email: ' Sam@Example.com ' })).toEqual({
      email: 'sam@example.com',
    });
  });

  it('changes only known categories, and only with real booleans', () => {
    expect(updateSharingSettingsSchema.parse({ workouts: true, everything: true })).toEqual({
      workouts: true,
    });
    expect(updateSharingSettingsSchema.safeParse({ workouts: 'yes' }).success).toBe(false);
  });
});
