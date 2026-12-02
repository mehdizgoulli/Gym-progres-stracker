import { trainingVolume } from '@gym/shared';
import type { LoggedSet, PersonalRecord, WorkoutSession, WorkoutSessionSummary } from '@gym/shared';

import { toIsoDate } from '../../common/dates/iso-date.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { exerciseSelect, toExercise } from '../exercises/exercise.mapper.js';

/** Baselines (no previous value) are stored but not presented as records. */
const REPORTED_RECORDS = { previousValue: { not: null } } satisfies Prisma.PersonalRecordWhereInput;

export const loggedSetSelect = {
  id: true,
  weightKg: true,
  reps: true,
  rpe: true,
  isWarmup: true,
} satisfies Prisma.SetLogSelect;

export const sessionDetailSelect = {
  id: true,
  date: true,
  name: true,
  notes: true,
  templateId: true,
  sets: {
    orderBy: [{ exercisePosition: 'asc' }, { setNumber: 'asc' }],
    select: { ...loggedSetSelect, exercise: { select: exerciseSelect } },
  },
  records: {
    where: REPORTED_RECORDS,
    orderBy: [{ type: 'asc' }, { reps: 'asc' }],
    select: {
      exerciseId: true,
      type: true,
      setLogId: true,
      reps: true,
      value: true,
      previousValue: true,
    },
  },
} satisfies Prisma.WorkoutSessionSelect;

export const sessionSummarySelect = {
  id: true,
  date: true,
  name: true,
  sets: { select: { exerciseId: true, weightKg: true, reps: true, isWarmup: true } },
  _count: { select: { records: { where: REPORTED_RECORDS } } },
} satisfies Prisma.WorkoutSessionSelect;

type SetRow = Prisma.SetLogGetPayload<{ select: typeof loggedSetSelect }>;
type DetailRow = Prisma.WorkoutSessionGetPayload<{ select: typeof sessionDetailSelect }>;
type SummaryRow = Prisma.WorkoutSessionGetPayload<{ select: typeof sessionSummarySelect }>;

export function toLoggedSet(row: SetRow): LoggedSet {
  return {
    id: row.id,
    weightKg: row.weightKg.toNumber(),
    reps: row.reps,
    rpe: row.rpe?.toNumber() ?? null,
    isWarmup: row.isWarmup,
  };
}

export function toWorkoutSession({ sets, records, ...row }: DetailRow): WorkoutSession {
  // A Map keeps insertion order, and the rows arrive in the order performed.
  const exercises = new Map<string, WorkoutSession['exercises'][number]>();
  for (const { exercise, ...set } of sets) {
    const entry = exercises.get(exercise.id) ?? {
      exercise: toExercise(exercise),
      sets: [],
      records: records.filter((record) => record.exerciseId === exercise.id).flatMap(toRecord),
    };
    entry.sets.push(toLoggedSet(set));
    exercises.set(exercise.id, entry);
  }
  const groups = [...exercises.values()];
  return {
    id: row.id,
    date: toIsoDate(row.date),
    name: row.name,
    notes: row.notes,
    templateId: row.templateId,
    volumeKg: trainingVolume(groups.flatMap((group) => group.sets)),
    exercises: groups,
  };
}

export function toSessionSummary(row: SummaryRow): WorkoutSessionSummary {
  return {
    id: row.id,
    date: toIsoDate(row.date),
    name: row.name,
    exerciseCount: new Set(row.sets.map((set) => set.exerciseId)).size,
    setCount: row.sets.length,
    volumeKg: trainingVolume(
      row.sets.map((set) => ({ ...set, weightKg: set.weightKg.toNumber() })),
    ),
    recordCount: row._count.records,
  };
}

function toRecord(row: DetailRow['records'][number]): PersonalRecord[] {
  if (row.previousValue === null) return [];
  return [
    {
      type: row.type,
      setId: row.setLogId,
      reps: row.reps,
      value: row.value.toNumber(),
      previousValue: row.previousValue.toNumber(),
    },
  ];
}
