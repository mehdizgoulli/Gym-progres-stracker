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

import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

const recordPageSchema = pageSchema(recordTimelineItemSchema);

export function fetchTrainedExercises(signal: AbortSignal): Promise<Exercise[]> {
  return apiClient.request('/progress/exercises', { schema: trainedExercisesSchema, signal });
}

export function fetchStrengthTrend(
  query: StrengthTrendQuery,
  signal: AbortSignal,
): Promise<StrengthTrend> {
  return apiClient.request(`/progress/strength${toQueryString({ ...query })}`, {
    schema: strengthTrendSchema,
    signal,
  });
}

export function fetchWeeklyVolume(
  range: ProgressRange,
  signal: AbortSignal,
): Promise<WeeklyVolume> {
  return apiClient.request(`/progress/volume${toQueryString({ ...range })}`, {
    schema: weeklyVolumeSchema,
    signal,
  });
}

export function fetchRecords(
  cursor: string | undefined,
  signal: AbortSignal,
): Promise<Page<RecordTimelineItem>> {
  return apiClient.request(`/progress/records${toQueryString({ cursor })}`, {
    schema: recordPageSchema,
    signal,
  });
}
