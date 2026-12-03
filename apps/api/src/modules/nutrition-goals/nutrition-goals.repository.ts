import type {
  ActivityLevel,
  NutritionGoal,
  NutritionGoalType,
  NutritionTargets,
  Sex,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { fromIsoDate, toIsoDate } from '../../common/dates/iso-date.js';
import { lockUser } from '../../common/db/lock-user.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Everything the targets depend on, as far as the user has given it. */
export interface GoalInputs {
  timezone: string;
  sex: Sex | null;
  birthDate: string | null;
  heightCm: number | null;
  activityLevel: ActivityLevel | null;
  goal: NutritionGoalType | null;
  /** The most recent body weight. */
  weightKg: number | null;
}

export type NewGoal = NutritionTargets &
  Pick<NutritionGoal, 'validFrom' | 'weightKg' | 'activityLevel' | 'goal'>;

const goalSelect = {
  validFrom: true,
  calories: true,
  proteinG: true,
  fatG: true,
  carbsG: true,
  bmrKcal: true,
  tdeeKcal: true,
  isRaisedToBmr: true,
  weightKg: true,
  activityLevel: true,
  goal: true,
} satisfies Prisma.NutritionGoalSelect;

@Injectable()
export class NutritionGoalsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findInputs(userId: string): Promise<GoalInputs | null> {
    return readInputs(this.prisma, userId);
  }

  async findValidOn(userId: string, date: string): Promise<NutritionGoal | null> {
    return readValidOn(this.prisma, userId, date);
  }

  /**
   * Reads the inputs, lets `calculate` turn them into a goal, and stores it from its day on. Past days
   * are never touched. Does nothing when there is no goal or it is the same as the one in force.
   */
  async recalculate(
    userId: string,
    calculate: (inputs: GoalInputs) => NewGoal | null,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const inputs = await readInputs(tx, userId);
      const next = inputs && calculate(inputs);
      if (!next) return;

      // After travelling west, "today" can be a day earlier than the last goal.
      await tx.nutritionGoal.deleteMany({
        where: { userId, validFrom: { gt: fromIsoDate(next.validFrom) } },
      });
      const current = await readValidOn(tx, userId, next.validFrom);
      if (current && isSameGoal(current, next)) return;

      const { validFrom, ...values } = next;
      const day = fromIsoDate(validFrom);
      await tx.nutritionGoal.upsert({
        where: { userId_validFrom: { userId, validFrom: day } },
        create: { userId, validFrom: day, ...values },
        update: values,
      });
    });
  }
}

async function readInputs(
  db: Prisma.TransactionClient,
  userId: string,
): Promise<GoalInputs | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      timezone: true,
      sex: true,
      birthDate: true,
      heightCm: true,
      activityLevel: true,
      goal: true,
      bodyMetrics: {
        where: { type: 'BODY_WEIGHT' },
        orderBy: { date: 'desc' },
        take: 1,
        select: { value: true },
      },
    },
  });
  if (!user) return null;
  const { bodyMetrics, birthDate, heightCm, ...rest } = user;
  return {
    ...rest,
    birthDate: birthDate && toIsoDate(birthDate),
    heightCm: heightCm?.toNumber() ?? null,
    weightKg: bodyMetrics[0]?.value.toNumber() ?? null,
  };
}

async function readValidOn(
  db: Prisma.TransactionClient,
  userId: string,
  date: string,
): Promise<NutritionGoal | null> {
  const row = await db.nutritionGoal.findFirst({
    where: { userId, validFrom: { lte: fromIsoDate(date) } },
    orderBy: { validFrom: 'desc' },
    select: goalSelect,
  });
  return row && { ...row, validFrom: toIsoDate(row.validFrom), weightKg: row.weightKg.toNumber() };
}

function isSameGoal(current: NutritionGoal, next: NewGoal): boolean {
  const restarted: NewGoal = { ...next, validFrom: current.validFrom };
  return Object.entries(restarted).every(
    ([key, value]) => current[key as keyof NutritionGoal] === value,
  );
}
