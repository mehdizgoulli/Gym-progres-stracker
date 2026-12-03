import {
  nextWorkoutSchema,
  pageSchema,
  workoutTemplateSchema,
  workoutTemplateSummarySchema,
} from '@gym/shared';
import type {
  CreateWorkoutTemplateInput,
  NextWorkout,
  Page,
  WorkoutTemplate,
  WorkoutTemplateSummary,
} from '@gym/shared';
import { z } from 'zod';

import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

const PATH = '/workout-templates';
const templatePageSchema = pageSchema(workoutTemplateSummarySchema);

const templatePath = (id: string) => `${PATH}/${encodeURIComponent(id)}`;

export function fetchTemplates(
  cursor: string | undefined,
  signal: AbortSignal,
): Promise<Page<WorkoutTemplateSummary>> {
  return apiClient.request(`${PATH}${toQueryString({ cursor })}`, {
    schema: templatePageSchema,
    signal,
  });
}

export function fetchNextWorkout(signal: AbortSignal): Promise<NextWorkout> {
  return apiClient.request(`${PATH}/next`, { schema: nextWorkoutSchema, signal });
}

export function fetchTemplate(id: string, signal: AbortSignal): Promise<WorkoutTemplate> {
  return apiClient.request(templatePath(id), { schema: workoutTemplateSchema, signal });
}

/** Creates the template, or replaces it when an id is given. */
export function saveTemplate(
  id: string | undefined,
  input: CreateWorkoutTemplateInput,
): Promise<WorkoutTemplate> {
  return apiClient.request(id === undefined ? PATH : templatePath(id), {
    method: id === undefined ? 'POST' : 'PATCH',
    body: input,
    schema: workoutTemplateSchema,
  });
}

export function deleteTemplate(id: string): Promise<undefined> {
  return apiClient.request(templatePath(id), { method: 'DELETE', schema: z.undefined() });
}
