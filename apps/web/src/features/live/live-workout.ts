import { setInputSchema } from '@gym/shared';
import type {
  Exercise,
  LastPerformance,
  SaveWorkoutSessionInput,
  WorkoutTemplate,
} from '@gym/shared';
import { z } from 'zod';

import { bestSet } from '@/lib/best-set';

const DEFAULT_SETS = 3;
export const REST_SECONDS = 120;
export const WARMUP_REST_SECONDS = 60;

const liveSetSchema = z.object({
  weightKg: z.number().nullable(),
  reps: z.number().nullable(),
  isWarmup: z.boolean(),
  done: z.boolean(),
});
export type LiveSet = z.infer<typeof liveSetSchema>;

const liveExerciseSchema = z.object({
  exerciseId: z.uuid(),
  name: z.string(),
  isBodyweight: z.boolean(),
  /** The best working set of last time, to beat. */
  toBeat: z.object({ weightKg: z.number(), reps: z.number() }).nullable(),
  sets: z.array(liveSetSchema),
});
export type LiveExercise = z.infer<typeof liveExerciseSchema>;

/** Kept on the device while training, so a locked phone or a closed tab loses nothing. */
export const liveWorkoutSchema = z.object({
  version: z.literal(1),
  date: z.iso.date(),
  name: z.string(),
  templateId: z.uuid().nullable(),
  startedAt: z.number(),
  /** Index of the exercise on screen. */
  current: z.number().int(),
  /** Epoch milliseconds, so the timer is right after the phone was asleep. */
  restEndsAt: z.number().nullable(),
  exercises: z.array(liveExerciseSchema),
});
export type LiveWorkout = z.infer<typeof liveWorkoutSchema>;

const emptySet = (reps: number | null = null): LiveSet => ({
  weightKg: null,
  reps,
  isWarmup: false,
  done: false,
});

/** Last time's sets as a starting point: usually the plan is to repeat or beat them. */
export function toLiveExercise(
  exercise: Exercise,
  last: LastPerformance | undefined,
  target: { sets: number; reps: number | null } = { sets: DEFAULT_SETS, reps: null },
): LiveExercise {
  const previous = last?.sets ?? [];
  const best = bestSet(previous);
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    isBodyweight: exercise.loadType === 'BODYWEIGHT',
    toBeat: best ? { weightKg: best.weightKg, reps: best.reps } : null,
    sets:
      previous.length > 0
        ? previous.map(({ weightKg, reps, isWarmup }) => ({
            weightKg,
            reps,
            isWarmup,
            done: false,
          }))
        : Array.from({ length: target.sets }, () => emptySet(target.reps)),
  };
}

interface StartOptions {
  date: string;
  now: number;
  template?: WorkoutTemplate;
  lastPerformances?: readonly LastPerformance[];
}

export function startWorkout({
  date,
  now,
  template,
  lastPerformances = [],
}: StartOptions): LiveWorkout {
  return {
    version: 1,
    date,
    name: template?.name ?? 'Workout',
    templateId: template?.id ?? null,
    startedAt: now,
    current: 0,
    restEndsAt: null,
    exercises:
      template?.exercises.map(({ exercise, targetSets, targetReps }) =>
        toLiveExercise(
          exercise,
          lastPerformances.find((item) => item.exerciseId === exercise.id),
          { sets: targetSets, reps: targetReps },
        ),
      ) ?? [],
  };
}

export type LiveAction =
  | { type: 'select'; index: number }
  | { type: 'edit'; exercise: number; set: number; changes: Partial<Omit<LiveSet, 'done'>> }
  | { type: 'tick'; exercise: number; set: number; now: number }
  | { type: 'untick'; exercise: number; set: number }
  | { type: 'addSet'; exercise: number }
  | { type: 'removeLastSet'; exercise: number }
  | { type: 'restoreSet'; exercise: number; set: LiveSet }
  | { type: 'addExercise'; exercise: LiveExercise }
  | { type: 'addRest'; seconds: number }
  | { type: 'stopRest' };

const updateSets = (
  workout: LiveWorkout,
  index: number,
  update: (sets: LiveSet[]) => LiveSet[],
): LiveWorkout => ({
  ...workout,
  exercises: workout.exercises.map((exercise, current) =>
    current === index ? { ...exercise, sets: update(exercise.sets) } : exercise,
  ),
});

export function liveReducer(workout: LiveWorkout, action: LiveAction): LiveWorkout {
  switch (action.type) {
    case 'select':
      return { ...workout, current: action.index };
    case 'edit':
      return updateSets(workout, action.exercise, (sets) =>
        sets.map((set, index) => (index === action.set ? { ...set, ...action.changes } : set)),
      );
    case 'tick': {
      const set = workout.exercises[action.exercise]?.sets[action.set];
      const seconds = set?.isWarmup ? WARMUP_REST_SECONDS : REST_SECONDS;
      return {
        ...updateSets(workout, action.exercise, (sets) =>
          sets.map((item, index) => (index === action.set ? { ...item, done: true } : item)),
        ),
        restEndsAt: action.now + seconds * 1000,
      };
    }
    case 'untick':
      return updateSets(workout, action.exercise, (sets) =>
        sets.map((item, index) => (index === action.set ? { ...item, done: false } : item)),
      );
    case 'addSet':
      return updateSets(workout, action.exercise, (sets) => {
        const last = sets.at(-1);
        return [...sets, last ? { ...last, isWarmup: false, done: false } : emptySet()];
      });
    case 'removeLastSet':
      return updateSets(workout, action.exercise, (sets) => sets.slice(0, -1));
    case 'restoreSet':
      return updateSets(workout, action.exercise, (sets) => [...sets, action.set]);
    case 'addExercise':
      return {
        ...workout,
        exercises: [...workout.exercises, action.exercise],
        current: workout.exercises.length,
      };
    case 'addRest':
      return workout.restEndsAt === null
        ? workout
        : { ...workout, restEndsAt: workout.restEndsAt + action.seconds * 1000 };
    case 'stopRest':
      return { ...workout, restEndsAt: null };
  }
}

/** A set as the API takes it, or the first reason it cannot be saved. */
export function parseLiveSet(
  set: LiveSet,
  isBodyweight: boolean,
): { input: SaveWorkoutSessionInput['exercises'][number]['sets'][number] } | { error: string } {
  const weightKg = isBodyweight && set.weightKg === null ? 0 : set.weightKg;
  const result = setInputSchema.safeParse({ ...set, weightKg, rpe: null });
  if (result.success) return { input: result.data };
  return { error: result.error.issues[0]?.message ?? 'Check this set' };
}

/** Only ticked sets are saved: the others were planned but not done. */
export function toSessionInput(workout: LiveWorkout): SaveWorkoutSessionInput {
  return {
    date: workout.date,
    name: workout.name,
    notes: '',
    templateId: workout.templateId,
    exercises: workout.exercises
      .map(({ exerciseId, isBodyweight, sets }) => ({
        exerciseId,
        sets: sets.flatMap((set) => {
          if (!set.done) return [];
          const parsed = parseLiveSet(set, isBodyweight);
          return 'input' in parsed ? [parsed.input] : [];
        }),
      }))
      .filter(({ sets }) => sets.length > 0),
  };
}

export function countSets(workout: LiveWorkout): { done: number; open: number } {
  const sets = workout.exercises.flatMap((exercise) => exercise.sets);
  const done = sets.filter((set) => set.done).length;
  return { done, open: sets.length - done };
}
