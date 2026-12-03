import { nutrientsForPortion, sumNutrients } from '@gym/shared';
import type {
  CreateFoodLogInput,
  FoodLogDay,
  FoodLogEntry,
  FoodLogQuery,
  UpdateFoodLogInput,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { NotFoundError } from '../../common/errors/domain-errors.js';
import { FoodsService } from '../foods/foods.service.js';
import { UsersService } from '../users/users.service.js';

import { FoodLogRepository } from './food-log.repository.js';

@Injectable()
export class FoodLogService {
  constructor(
    private readonly log: FoodLogRepository,
    private readonly foods: FoodsService,
    private readonly users: UsersService,
  ) {}

  async getDay(userId: string, { date }: FoodLogQuery): Promise<FoodLogDay> {
    const entries = await this.log.findDay(userId, date);
    const portions = entries.map(({ food, grams }) => nutrientsForPortion(food.per100g, grams));
    return { date, entries, totals: sumNutrients(portions) };
  }

  async create(userId: string, input: CreateFoodLogInput): Promise<FoodLogEntry[]> {
    await this.users.assertNotInFuture(userId, input.date);
    await this.foods.assertVisible(
      userId,
      input.items.map((item) => item.foodId),
    );
    return this.log.create(userId, input);
  }

  async update(userId: string, id: string, input: UpdateFoodLogInput): Promise<FoodLogEntry> {
    const entry = await this.log.update(userId, id, input);
    if (!entry) throw new NotFoundError('FoodLog');
    return entry;
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.log.delete(userId, id))) throw new NotFoundError('FoodLog');
  }
}
