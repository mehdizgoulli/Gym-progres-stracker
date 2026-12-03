import type {
  ApplyMealTemplateInput,
  CreateMealTemplateInput,
  FoodLogEntry,
  MealTemplate,
  Page,
  PaginationQuery,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { NotFoundError } from '../../common/errors/domain-errors.js';
import { toPage } from '../../common/pagination/page.js';
import { FoodLogService } from '../food-log/food-log.service.js';
import { FoodsService } from '../foods/foods.service.js';

import { MealTemplatesRepository } from './meal-templates.repository.js';

@Injectable()
export class MealTemplatesService {
  constructor(
    private readonly templates: MealTemplatesRepository,
    private readonly foods: FoodsService,
    private readonly foodLog: FoodLogService,
  ) {}

  async list(userId: string, query: PaginationQuery): Promise<Page<MealTemplate>> {
    return toPage(await this.templates.list(userId, query), query.limit);
  }

  async create(userId: string, input: CreateMealTemplateInput): Promise<MealTemplate> {
    await this.foods.assertVisible(
      userId,
      input.items.map((item) => item.foodId),
    );
    return this.templates.create(userId, input);
  }

  async apply(userId: string, id: string, input: ApplyMealTemplateInput): Promise<FoodLogEntry[]> {
    const template = await this.templates.find(userId, id);
    if (!template) throw new NotFoundError('MealTemplate');
    const items = template.items.map(({ food, grams }) => ({ foodId: food.id, grams }));
    return this.foodLog.create(userId, { ...input, items });
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.templates.delete(userId, id))) throw new NotFoundError('MealTemplate');
  }
}
