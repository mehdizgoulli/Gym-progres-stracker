import {
  lastPerformanceSchema,
  pageSchema,
  workoutSessionSchema,
  workoutSessionSummarySchema,
} from '@gym/shared';
import type {
  LastPerformance,
  Page,
  SaveWorkoutSessionInput,
  WorkoutSession,
  WorkoutSessionSummary,
} from '@gym/shared';
import { z } from 'zod';

import { ownerPath } from '@/lib/api/owner-path';
import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

const PATH = '/workout-sessions';
const sessionPageSchema = pageSchema(workoutSessionSummarySchema);
const lastPerformancesSchema = z.array(lastPerformanceSchema);

const sessionPath = (id: string) => `${PATH}/${encodeURIComponent(id)}`;

export function fetchSessions(
  cursor: string | undefined,
  friendId: string | undefined,
  signal: AbortSignal,
): Promise<Page<WorkoutSessionSummary>> {
  return apiClient.request(ownerPath(`${PATH}${toQueryString({ cursor })}`, friendId), {
    schema: sessionPageSchema,
    signal,
  });
}

export function fetchSession(
  id: string,
  friendId: string | undefined,
  signal: AbortSignal,
): Promise<WorkoutSession> {
  return apiClient.request(ownerPath(sessionPath(id), friendId), {
    schema: workoutSessionSchema,
    signal,
  });
}

export interface LastPerformanceFilters {
  exerciseIds: string[];
  onOrBefore: string;
  excludeSessionId: string | undefined;
}

export function fetchLastPerformances(
  { exerciseIds, ...filters }: LastPerformanceFilters,
  signal: AbortSignal,
): Promise<LastPerformance[]> {
  const query = toQueryString({ ...filters, exerciseIds: exerciseIds.join(',') });
  return apiClient.request(`${PATH}/last-performances${query}`, {
    schema: lastPerformancesSchema,
    signal,
  });
}

/** Creates the session, or replaces it when an id is given. */
export function saveSession(
  id: string | undefined,
  input: SaveWorkoutSessionInput,
): Promise<WorkoutSession> {
  return apiClient.request(id === undefined ? PATH : sessionPath(id), {
    method: id === undefined ? 'POST' : 'PUT',
    body: input,
    schema: workoutSessionSchema,
  });
}

export function deleteSession(id: string): Promise<undefined> {
  return apiClient.request(sessionPath(id), { method: 'DELETE', schema: z.undefined() });
}
