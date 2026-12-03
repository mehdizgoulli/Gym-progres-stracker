import { computeRecordHistory } from '@gym/shared';
import type { ExerciseSession } from '@gym/shared';

import type { Prisma } from '../../generated/prisma/client.js';

interface DatedSession extends ExerciseSession {
  date: Date;
  sets: { id: string; weightKg: number; reps: number }[];
}

/**
 * Replaces the stored records of these exercises with ones computed from the full history.
 * Must run in the transaction that changed the sets, with the user locked (see lockUser).
 */
export async function rebuildRecords(
  tx: Prisma.TransactionClient,
  userId: string,
  exerciseIds: readonly string[],
): Promise<void> {
  const exerciseFilter = { in: [...new Set(exerciseIds)] };
  await tx.personalRecord.deleteMany({ where: { userId, exerciseId: exerciseFilter } });

  const sets = await tx.setLog.findMany({
    where: { exerciseId: exerciseFilter, isWarmup: false, session: { userId } },
    // Session ids are time-ordered (UUID v7), which orders sessions of the same day.
    orderBy: [{ session: { date: 'asc' } }, { sessionId: 'asc' }, { setNumber: 'asc' }],
    select: {
      id: true,
      exerciseId: true,
      sessionId: true,
      weightKg: true,
      reps: true,
      session: { select: { date: true } },
    },
  });

  const byExercise = new Map<string, Map<string, DatedSession>>();
  for (const { exerciseId, sessionId, session, ...set } of sets) {
    const sessions = byExercise.get(exerciseId) ?? new Map<string, DatedSession>();
    const entry = sessions.get(sessionId) ?? { sessionId, date: session.date, sets: [] };
    entry.sets.push({ ...set, weightKg: set.weightKg.toNumber() });
    byExercise.set(exerciseId, sessions.set(sessionId, entry));
  }

  const records = [...byExercise].flatMap(([exerciseId, sessions]) =>
    computeRecordHistory([...sessions.values()]).flatMap(({ setId, ...record }) => {
      const session = sessions.get(record.sessionId);
      return session
        ? [{ ...record, userId, exerciseId, setLogId: setId, achievedAt: session.date }]
        : [];
    }),
  );
  await tx.personalRecord.createMany({ data: records });
}

/** Serializes a user's session changes; otherwise two could each miss the other's sets. */
export async function lockUser(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
}
