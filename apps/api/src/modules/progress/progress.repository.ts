import { E1RM_MAX_REPS } from '@gym/shared';
import type {
  Exercise,
  ExerciseBestsList,
  MuscleGroup,
  PaginationQuery,
  ProgressRange,
  RecordTimelineItem,
  StrengthTrendQuery,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { toIsoDate } from '../../common/dates/iso-date.js';
import { pageArgs } from '../../common/pagination/page.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { exerciseSelect, toExercise } from '../exercises/exercise.mapper.js';

const TRAINED_EXERCISES_MAX = 200;

/** Sets that have an estimated 1RM; must agree with estimateOneRepMax() in packages/shared. */
const HAS_E1RM = Prisma.sql`NOT l.is_warmup AND l.weight_kg > 0 AND l.reps <= ${E1RM_MAX_REPS}`;

export interface DailyBestWeight {
  date: string;
  reps: number;
  weightKg: number;
}

export interface WeeklyMuscleVolume {
  weekStart: string;
  muscleGroup: MuscleGroup;
  volumeKg: number;
}

@Injectable()
export class ProgressRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findTrainedExercises(userId: string): Promise<Exercise[]> {
    const ranked = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT l.exercise_id AS id
      FROM set_logs l
      JOIN workout_sessions s ON s.id = l.session_id
      WHERE s.user_id = ${userId}::uuid AND ${HAS_E1RM}
      GROUP BY l.exercise_id
      ORDER BY COUNT(DISTINCT l.session_id) DESC, l.exercise_id
      LIMIT ${TRAINED_EXERCISES_MAX}`;
    const rows = await this.prisma.exercise.findMany({
      where: { id: { in: ranked.map((row) => row.id) } },
      select: exerciseSelect,
    });
    const byId = new Map(rows.map((row) => [row.id, toExercise(row)]));
    return ranked.flatMap(({ id }) => byId.get(id) ?? []);
  }

  /** The heaviest weight per day and rep count: all that the best e1RM of a day can come from. */
  async findDailyBestWeights(
    userId: string,
    query: StrengthTrendQuery,
  ): Promise<DailyBestWeight[]> {
    const rows = await this.prisma.$queryRaw<{ date: Date; reps: number; weight_kg: number }[]>`
      SELECT s.date, l.reps, MAX(l.weight_kg)::float8 AS weight_kg
      FROM set_logs l
      JOIN workout_sessions s ON s.id = l.session_id
      WHERE s.user_id = ${userId}::uuid
        AND l.exercise_id = ${query.exerciseId}::uuid
        AND s.date BETWEEN ${query.from}::date AND ${query.to}::date
        AND ${HAS_E1RM}
      GROUP BY s.date, l.reps
      ORDER BY s.date`;
    return rows.map((row) => ({
      date: toIsoDate(row.date),
      reps: row.reps,
      weightKg: row.weight_kg,
    }));
  }

  /** Only weeks and muscle groups with training. Same rule as trainingVolume(): no warm-ups. */
  async findWeeklyVolume(userId: string, range: ProgressRange): Promise<WeeklyMuscleVolume[]> {
    const rows = await this.prisma.$queryRaw<
      { week_start: Date; muscle_group: MuscleGroup; volume_kg: number }[]
    >`
      SELECT
        date_trunc('week', s.date::timestamp)::date AS week_start,
        e.muscle_group,
        SUM(l.weight_kg * l.reps)::float8 AS volume_kg
      FROM set_logs l
      JOIN workout_sessions s ON s.id = l.session_id
      JOIN exercises e ON e.id = l.exercise_id
      WHERE s.user_id = ${userId}::uuid
        AND s.date BETWEEN ${range.from}::date AND ${range.to}::date
        AND NOT l.is_warmup
        AND l.weight_kg > 0
      GROUP BY week_start, e.muscle_group`;
    return rows.map((row) => ({
      weekStart: toIsoDate(row.week_start),
      muscleGroup: row.muscle_group,
      volumeKg: row.volume_kg,
    }));
  }

  /** The best value per exercise and kind of record, baselines included. */
  async findBests(userId: string, exerciseIds: string[]): Promise<ExerciseBestsList> {
    const rows = await this.prisma.personalRecord.groupBy({
      by: ['exerciseId', 'type', 'reps'],
      where: {
        userId,
        exerciseId: { in: exerciseIds },
        type: { in: ['BEST_E1RM', 'MAX_WEIGHT_AT_REPS'] },
      },
      _max: { value: true },
    });
    const byExercise = new Map<string, ExerciseBestsList[number]>();
    for (const { exerciseId, type, reps, _max } of rows) {
      const value = _max.value?.toNumber();
      if (value === undefined) continue;
      const bests = byExercise.get(exerciseId) ?? { exerciseId, e1rmKg: null, weightByReps: {} };
      if (type === 'BEST_E1RM') bests.e1rmKg = value;
      else if (reps !== null) bests.weightByReps[String(reps)] = value;
      byExercise.set(exerciseId, bests);
    }
    return [...byExercise.values()];
  }

  /** Newest first, without baselines. May return one row more than the limit; see toPage(). */
  async listRecords(userId: string, query: PaginationQuery): Promise<RecordTimelineItem[]> {
    const rows = await this.prisma.personalRecord.findMany({
      where: { userId, previousValue: { not: null } },
      orderBy: [{ achievedAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        achievedAt: true,
        sessionId: true,
        type: true,
        reps: true,
        value: true,
        previousValue: true,
        exercise: { select: { name: true } },
      },
      ...pageArgs(query),
    });
    return rows.map((row) => ({
      id: row.id,
      date: toIsoDate(row.achievedAt),
      sessionId: row.sessionId,
      exerciseName: row.exercise.name,
      type: row.type,
      reps: row.reps,
      value: row.value.toNumber(),
      previousValue: row.previousValue?.toNumber() ?? 0,
    }));
  }
}
