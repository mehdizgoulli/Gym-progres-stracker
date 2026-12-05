import type {
  LastPerformance,
  LastPerformanceQuery,
  PaginationQuery,
  ProgressRange,
  SaveWorkoutSessionInput,
  WorkoutSession,
  WorkoutSessionSummary,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { fromIsoDate, toIsoDate } from '../../common/dates/iso-date.js';
import { lockUser } from '../../common/db/lock-user.js';
import { pageArgs } from '../../common/pagination/page.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

import { rebuildRecords } from './rebuild-records.js';
import {
  loggedSetSelect,
  sessionDetailSelect,
  sessionSummarySelect,
  toLoggedSet,
  toSessionSummary,
  toWorkoutSession,
} from './workout-session.mapper.js';

@Injectable()
export class WorkoutSessionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first. May return one row more than the limit; see toPage(). */
  async list(userId: string, query: PaginationQuery): Promise<WorkoutSessionSummary[]> {
    const rows = await this.prisma.workoutSession.findMany({
      where: { userId },
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      select: sessionSummarySelect,
      ...pageArgs(query),
    });
    return rows.map(toSessionSummary);
  }

  async find(userId: string, id: string): Promise<WorkoutSession | null> {
    return findDetail(this.prisma, userId, id);
  }

  async countByUser(userIds: string[], range: ProgressRange): Promise<Map<string, number>> {
    const rows = await this.prisma.workoutSession.groupBy({
      by: ['userId'],
      where: {
        userId: { in: userIds },
        date: { gte: fromIsoDate(range.from), lte: fromIsoDate(range.to) },
      },
      _count: true,
    });
    return new Map(rows.map((row) => [row.userId, row._count]));
  }

  create(userId: string, input: SaveWorkoutSessionInput): Promise<WorkoutSession | null> {
    return this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const { id } = await tx.workoutSession.create({
        data: { userId, templateId: input.templateId, ...sessionFields(input) },
        select: { id: true },
      });
      await tx.setLog.createMany({ data: toSetRows(id, input) });
      await rebuildRecords(tx, userId, loggedExerciseIds(input));
      return findDetail(tx, userId, id);
    });
  }

  /** Replaces everything except where the session came from. Null if it is not this user's. */
  replace(
    userId: string,
    id: string,
    input: SaveWorkoutSessionInput,
  ): Promise<WorkoutSession | null> {
    return this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const { count } = await tx.workoutSession.updateMany({
        where: { id, userId },
        data: sessionFields(input),
      });
      if (count === 0) return null;

      const before = await findExerciseIds(tx, id);
      await tx.setLog.deleteMany({ where: { sessionId: id } });
      await tx.setLog.createMany({ data: toSetRows(id, input) });
      await rebuildRecords(tx, userId, [...before, ...loggedExerciseIds(input)]);
      return findDetail(tx, userId, id);
    });
  }

  delete(userId: string, id: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const exerciseIds = await findExerciseIds(tx, id);
      const { count } = await tx.workoutSession.deleteMany({ where: { id, userId } });
      if (count === 0) return false;
      await rebuildRecords(tx, userId, exerciseIds);
      return true;
    });
  }

  /** For each exercise, all sets of the most recent session in which the user did it. */
  async findLastPerformances(
    userId: string,
    query: LastPerformanceQuery,
  ): Promise<LastPerformance[]> {
    const exclude = query.excludeSessionId;
    const latest = await this.prisma.$queryRaw<
      { exercise_id: string; session_id: string; date: Date }[]
    >`
      SELECT DISTINCT ON (l.exercise_id) l.exercise_id, l.session_id, s.date
      FROM set_logs l
      JOIN workout_sessions s ON s.id = l.session_id
      WHERE s.user_id = ${userId}::uuid
        AND l.exercise_id = ANY(${query.exerciseIds}::uuid[])
        AND s.date <= ${query.onOrBefore}::date
        ${exclude === undefined ? Prisma.empty : Prisma.sql`AND s.id <> ${exclude}::uuid`}
      ORDER BY l.exercise_id, s.date DESC, s.id DESC`;
    if (latest.length === 0) return [];

    const sets = await this.prisma.setLog.findMany({
      where: {
        OR: latest.map((row) => ({ exerciseId: row.exercise_id, sessionId: row.session_id })),
      },
      orderBy: { setNumber: 'asc' },
      select: { ...loggedSetSelect, exerciseId: true },
    });
    return latest.map((row) => ({
      exerciseId: row.exercise_id,
      date: toIsoDate(row.date),
      sets: sets.filter((set) => set.exerciseId === row.exercise_id).map(toLoggedSet),
    }));
  }
}

async function findDetail(
  db: Prisma.TransactionClient,
  userId: string,
  id: string,
): Promise<WorkoutSession | null> {
  const row = await db.workoutSession.findFirst({
    where: { id, userId },
    select: sessionDetailSelect,
  });
  return row && toWorkoutSession(row);
}

async function findExerciseIds(tx: Prisma.TransactionClient, sessionId: string): Promise<string[]> {
  const rows = await tx.setLog.findMany({
    where: { sessionId },
    distinct: ['exerciseId'],
    select: { exerciseId: true },
  });
  return rows.map((row) => row.exerciseId);
}

function sessionFields(input: SaveWorkoutSessionInput) {
  return { date: fromIsoDate(input.date), name: input.name, notes: input.notes };
}

function loggedExerciseIds(input: SaveWorkoutSessionInput): string[] {
  return input.exercises.map((item) => item.exerciseId);
}

function toSetRows(sessionId: string, input: SaveWorkoutSessionInput) {
  return input.exercises.flatMap(({ exerciseId, sets }, exercisePosition) =>
    sets.map(({ weightKg, reps, rpe, isWarmup }, index) => ({
      sessionId,
      exerciseId,
      exercisePosition,
      setNumber: index + 1,
      weightKg,
      reps,
      rpe,
      isWarmup,
    })),
  );
}
