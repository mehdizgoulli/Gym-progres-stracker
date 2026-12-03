import type { Food, FoodInput, FoodListQuery, RecentFood } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { escapeLike } from '../../common/db/escape-like.js';
import {
  FOREIGN_KEY_VIOLATION,
  UNIQUE_VIOLATION,
  isPrismaError,
} from '../../common/errors/prisma-errors.js';
import { pageArgs } from '../../common/pagination/page.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

import { foodSelect, toFood } from './food.mapper.js';

const RECENT_FOODS_MAX = 20;
const SEARCH_WORDS_MAX = 6;

/** Products from Open Food Facts plus the user's own foods, never anyone else's. */
const visibleTo = (userId: string): Prisma.FoodWhereInput => ({
  OR: [{ createdById: null }, { createdById: userId }],
});

@Injectable()
export class FoodsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Every word must appear in the name or brand. May return one row more than the limit. */
  async list(userId: string, query: FoodListQuery): Promise<Food[]> {
    const words = (query.search ?? '').split(/\s+/).filter(Boolean).slice(0, SEARCH_WORDS_MAX);
    const rows = await this.prisma.food.findMany({
      where: {
        AND: [
          visibleTo(userId),
          ...words.map((word) => {
            const contains = { contains: escapeLike(word), mode: 'insensitive' as const };
            return { OR: [{ name: contains }, { brand: contains }] };
          }),
        ],
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: foodSelect,
      ...pageArgs(query),
    });
    return rows.map(toFood);
  }

  /** What the user logged last, newest first. */
  async findRecent(userId: string): Promise<RecentFood[]> {
    const recent = await this.prisma.$queryRaw<{ food_id: string; grams: number }[]>`
      SELECT food_id, grams::float8 AS grams
      FROM (
        SELECT DISTINCT ON (food_id) food_id, grams, id
        FROM food_logs
        WHERE user_id = ${userId}::uuid
        ORDER BY food_id, id DESC
      ) AS latest
      ORDER BY id DESC
      LIMIT ${RECENT_FOODS_MAX}`;
    const rows = await this.prisma.food.findMany({
      where: { id: { in: recent.map((row) => row.food_id) }, ...visibleTo(userId) },
      select: foodSelect,
    });
    const byId = new Map(rows.map((row) => [row.id, toFood(row)]));
    return recent.flatMap(({ food_id: foodId, grams }) => {
      const food = byId.get(foodId);
      return food ? [{ food, lastGrams: grams }] : [];
    });
  }

  countVisible(userId: string, ids: string[]): Promise<number> {
    return this.prisma.food.count({ where: { ...visibleTo(userId), id: { in: ids } } });
  }

  async findByOffCode(offCode: string): Promise<Food | null> {
    const row = await this.prisma.food.findUnique({ where: { offCode }, select: foodSelect });
    return row && toFood(row);
  }

  /** If two users import the same product at once, both get the same row. */
  async createFromOff(offCode: string, input: FoodInput): Promise<Food> {
    try {
      const row = await this.prisma.food.create({
        data: { source: 'OPEN_FOOD_FACTS', offCode, ...toColumns(input) },
        select: foodSelect,
      });
      return toFood(row);
    } catch (error) {
      const existing = isPrismaError(error, UNIQUE_VIOLATION)
        ? await this.findByOffCode(offCode)
        : null;
      if (existing) return existing;
      throw error;
    }
  }

  async createCustom(userId: string, input: FoodInput): Promise<Food> {
    const row = await this.prisma.food.create({
      data: { source: 'CUSTOM', createdById: userId, ...toColumns(input) },
      select: foodSelect,
    });
    return toFood(row);
  }

  /** Shared products have no creator, so they never match and stay read-only. */
  async updateOwned(userId: string, id: string, input: FoodInput): Promise<Food | null> {
    const [row] = await this.prisma.food.updateManyAndReturn({
      where: { id, createdById: userId },
      data: toColumns(input),
      select: foodSelect,
    });
    return row ? toFood(row) : null;
  }

  async deleteOwned(userId: string, id: string): Promise<'deleted' | 'not_found' | 'in_use'> {
    try {
      const { count } = await this.prisma.food.deleteMany({ where: { id, createdById: userId } });
      return count > 0 ? 'deleted' : 'not_found';
    } catch (error) {
      if (isPrismaError(error, FOREIGN_KEY_VIOLATION)) return 'in_use';
      throw error;
    }
  }
}

function toColumns({ name, brand, per100g }: FoodInput) {
  return {
    name,
    brand,
    kcal: per100g.kcal,
    proteinG: per100g.proteinG,
    carbsG: per100g.carbsG,
    fatG: per100g.fatG,
  };
}
