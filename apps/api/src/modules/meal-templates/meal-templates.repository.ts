import type { CreateMealTemplateInput, MealTemplate, PaginationQuery } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { pageArgs } from '../../common/pagination/page.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { foodSelect, toFood } from '../foods/food.mapper.js';

const mealTemplateSelect = {
  id: true,
  name: true,
  items: {
    orderBy: { position: 'asc' },
    select: { grams: true, food: { select: foodSelect } },
  },
} satisfies Prisma.MealTemplateSelect;

type MealTemplateRow = Prisma.MealTemplateGetPayload<{ select: typeof mealTemplateSelect }>;

@Injectable()
export class MealTemplatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** May return one row more than the limit; see toPage(). */
  async list(userId: string, query: PaginationQuery): Promise<MealTemplate[]> {
    const rows = await this.prisma.mealTemplate.findMany({
      where: { userId },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: mealTemplateSelect,
      ...pageArgs(query),
    });
    return rows.map(toMealTemplate);
  }

  async find(userId: string, id: string): Promise<MealTemplate | null> {
    const row = await this.prisma.mealTemplate.findFirst({
      where: { id, userId },
      select: mealTemplateSelect,
    });
    return row && toMealTemplate(row);
  }

  async create(userId: string, input: CreateMealTemplateInput): Promise<MealTemplate> {
    const row = await this.prisma.mealTemplate.create({
      data: {
        userId,
        name: input.name,
        items: {
          createMany: {
            data: input.items.map(({ foodId, grams }, position) => ({ foodId, grams, position })),
          },
        },
      },
      select: mealTemplateSelect,
    });
    return toMealTemplate(row);
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.mealTemplate.deleteMany({ where: { id, userId } });
    return count > 0;
  }
}

function toMealTemplate({ items, ...template }: MealTemplateRow): MealTemplate {
  return {
    ...template,
    items: items.map(({ grams, food }) => ({ grams: grams.toNumber(), food: toFood(food) })),
  };
}
