import type { CreateFoodLogInput, FoodLogEntry, UpdateFoodLogInput } from '@gym/shared';
import { Injectable } from '@nestjs/common';
import { v7 as uuidv7 } from 'uuid';

import { fromIsoDate } from '../../common/dates/iso-date.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { foodSelect, toFood } from '../foods/food.mapper.js';

const entrySelect = {
  id: true,
  mealType: true,
  grams: true,
  food: { select: foodSelect },
} satisfies Prisma.FoodLogSelect;

type EntryRow = Prisma.FoodLogGetPayload<{ select: typeof entrySelect }>;

@Injectable()
export class FoodLogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findDay(userId: string, date: string): Promise<FoodLogEntry[]> {
    const rows = await this.prisma.foodLog.findMany({
      where: { userId, date: fromIsoDate(date) },
      orderBy: { id: 'asc' },
      select: entrySelect,
    });
    return rows.map(toEntry);
  }

  async create(userId: string, input: CreateFoodLogInput): Promise<FoodLogEntry[]> {
    const rows = await this.prisma.foodLog.createManyAndReturn({
      data: input.items.map(({ foodId, grams }) => ({
        // Ids of this generator increase even within a millisecond, which keeps the given order.
        id: uuidv7(),
        userId,
        date: fromIsoDate(input.date),
        mealType: input.mealType,
        foodId,
        grams,
      })),
      select: entrySelect,
    });
    return rows.map(toEntry);
  }

  async update(
    userId: string,
    id: string,
    { grams }: UpdateFoodLogInput,
  ): Promise<FoodLogEntry | null> {
    const [row] = await this.prisma.foodLog.updateManyAndReturn({
      where: { id, userId },
      data: { grams },
      select: entrySelect,
    });
    return row ? toEntry(row) : null;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.foodLog.deleteMany({ where: { id, userId } });
    return count > 0;
  }
}

function toEntry(row: EntryRow): FoodLogEntry {
  return {
    id: row.id,
    mealType: row.mealType,
    grams: row.grams.toNumber(),
    food: toFood(row.food),
  };
}
