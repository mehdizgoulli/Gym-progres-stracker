import {
  pageSchema,
  recordTimelineItemSchema,
  strengthTrendSchema,
  trainedExercisesSchema,
  weeklyVolumeSchema,
} from '@gym/shared';
import type {
  Exercise,
  Page,
  ProgressRange,
  RecordTimelineItem,
  StrengthTrend,
  StrengthTrendQuery,
  WeeklyVolume,
} from '@gym/shared';

import { ownerPath } from '@/lib/api/owner-path';
import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

const recordPageSchema = pageSchema(recordTimelineItemSchema);

export function fetchTrainedExercises(
  friendId: string | undefined,
  signal: AbortSignal,
): Promise<Exercise[]> {
  return apiClient.request(ownerPath('/progress/exercises', friendId), {
    schema: trainedExercisesSchema,
    signal,
  });
}

export function fetchStrengthTrend(
  query: StrengthTrendQuery,
  friendId: string | undefined,
  signal: AbortSignal,
): Promise<StrengthTrend> {
  return apiClient.request(
    ownerPath(`/progress/strength${toQueryString({ ...query })}`, friendId),
    {
      schema: strengthTrendSchema,
      signal,
    },
  );
}

export function fetchWeeklyVolume(
  range: ProgressRange,
  friendId: string | undefined,
  signal: AbortSignal,
): Promise<WeeklyVolume> {
  return apiClient.request(ownerPath(`/progress/volume${toQueryString({ ...range })}`, friendId), {
    schema: weeklyVolumeSchema,
    signal,
  });
}

export function fetchRecords(
  cursor: string | undefined,
  friendId: string | undefined,
  signal: AbortSignal,
): Promise<Page<RecordTimelineItem>> {
  return apiClient.request(ownerPath(`/progress/records${toQueryString({ cursor })}`, friendId), {
    schema: recordPageSchema,
    signal,
  });
}
