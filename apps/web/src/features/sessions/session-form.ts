import {
  sessionDateSchema,
  sessionNameSchema,
  sessionNotesSchema,
  setInputSchema,
} from '@gym/shared';
import type {
  Exercise,
  SaveWorkoutSessionInput,
  WorkoutSession,
  WorkoutTemplate,
} from '@gym/shared';
import { z } from 'zod';

const DEFAULT_SETS = 3;

/** One grid row. Null means left empty; NaN means text that is not a number. */
export interface SetFields {
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  isWarmup: boolean;
}

export interface ExerciseFields {
  exerciseId: string;
  name: string;
  isBodyweight: boolean;
  /** Shown as a placeholder when there is no previous performance. */
  targetReps: number | null;
  sets: SetFields[];
}

export interface SessionFields {
  date: string;
  name: string;
  notes: string;
  exercises: ExerciseFields[];
}

export const emptySet = (): SetFields => ({
  weightKg: null,
  reps: null,
  rpe: null,
  isWarmup: false,
});

export function toExerciseFields(
  exercise: Exercise,
  targets: { targetSets: number; targetReps: number | null } = {
    targetSets: DEFAULT_SETS,
    targetReps: null,
  },
): ExerciseFields {
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    isBodyweight: exercise.loadType === 'BODYWEIGHT',
    targetReps: targets.targetReps,
    sets: Array.from({ length: targets.targetSets }, emptySet),
  };
}

export function fieldsForNewSession(date: string, template?: WorkoutTemplate): SessionFields {
  return {
    date,
    name: template?.name ?? 'Workout',
    notes: '',
    exercises: template?.exercises.map((item) => toExerciseFields(item.exercise, item)) ?? [],
  };
}

export function fieldsFromSession(session: WorkoutSession): SessionFields {
  return {
    date: session.date,
    name: session.name,
    notes: session.notes,
    exercises: session.exercises.map(({ exercise, sets }) => ({
      ...toExerciseFields(exercise),
      sets: sets.map(({ weightKg, reps, rpe, isWarmup }) => ({ weightKg, reps, rpe, isWarmup })),
    })),
  };
}

const isBlank = (set: SetFields) => set.weightKg === null && set.reps === null && set.rpe === null;

/** Bodyweight sets without extra load can leave the weight empty. */
const withWeight = (set: SetFields, isBodyweight: boolean): SetFields =>
  isBodyweight && set.weightKg === null ? { ...set, weightKg: 0 } : set;

/** Empty rows are fine: they are sets that were not done. Filled ones follow the shared schema. */
export const sessionFormSchema = z.object({
  date: sessionDateSchema,
  name: sessionNameSchema,
  notes: sessionNotesSchema,
  exercises: z
    .array(z.custom<ExerciseFields>())
    .superRefine((exercises, context) => {
      exercises.forEach(({ sets, isBodyweight }, exerciseIndex) => {
        sets.forEach((set, setIndex) => {
          if (isBlank(set)) return;
          const result = setInputSchema.safeParse(withWeight(set, isBodyweight));
          result.error?.issues.forEach(({ path, message }) => {
            context.addIssue({
              code: 'custom',
              path: [exerciseIndex, 'sets', setIndex, ...path],
              message,
            });
          });
        });
      });
    })
    .refine((exercises) => exercises.some(({ sets }) => !sets.every(isBlank)), {
      error: 'Log at least one set',
    }),
});

/** Drops empty rows and exercises that were skipped. Expects validated fields. */
export function toSessionInput(
  fields: SessionFields,
  templateId: string | null,
): SaveWorkoutSessionInput {
  return {
    date: fields.date,
    name: fields.name,
    notes: fields.notes,
    templateId,
    exercises: fields.exercises
      .map(({ exerciseId, isBodyweight, sets }) => ({
        exerciseId,
        sets: sets
          .filter((set) => !isBlank(set))
          .map((set) => setInputSchema.parse(withWeight(set, isBodyweight))),
      }))
      .filter(({ sets }) => sets.length > 0),
  };
}
