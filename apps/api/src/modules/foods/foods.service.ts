import type {
  Food,
  FoodInput,
  FoodListQuery,
  ImportFoodInput,
  OffProduct,
  OffSearchQuery,
  Page,
  RecentFood,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/domain-errors.js';
import { toPage } from '../../common/pagination/page.js';
import { OpenFoodFactsClient } from '../open-food-facts/open-food-facts.client.js';

import { FoodsRepository } from './foods.repository.js';

@Injectable()
export class FoodsService {
  constructor(
    private readonly foods: FoodsRepository,
    private readonly openFoodFacts: OpenFoodFactsClient,
  ) {}

  async list(userId: string, query: FoodListQuery): Promise<Page<Food>> {
    return toPage(await this.foods.list(userId, query), query.limit);
  }

  getRecent(userId: string): Promise<RecentFood[]> {
    return this.foods.findRecent(userId);
  }

  searchOpenFoodFacts(query: OffSearchQuery): Promise<OffProduct[]> {
    return this.openFoodFacts.search(query.search);
  }

  /** Fetches a product once; after that it comes from our own database. */
  async importFromOpenFoodFacts({ code }: ImportFoodInput): Promise<Food> {
    const known = await this.foods.findByOffCode(code);
    if (known) return known;

    const input = await this.openFoodFacts.fetchFood(code);
    if (!input) {
      throw new ValidationError([
        {
          path: 'code',
          message: 'This product has no usable nutrition values. Please create it yourself.',
        },
      ]);
    }
    return this.foods.createFromOff(code, input);
  }

  /** Throws unless the user may use all of these foods. */
  async assertVisible(userId: string, foodIds: string[]): Promise<void> {
    const ids = [...new Set(foodIds)];
    if ((await this.foods.countVisible(userId, ids)) === ids.length) return;
    throw new ValidationError([{ path: 'items', message: 'One of these foods no longer exists' }]);
  }

  create(userId: string, input: FoodInput): Promise<Food> {
    return this.foods.createCustom(userId, input);
  }

  async update(userId: string, id: string, input: FoodInput): Promise<Food> {
    const food = await this.foods.updateOwned(userId, id, input);
    if (!food) throw new NotFoundError('Food');
    return food;
  }

  async delete(userId: string, id: string): Promise<void> {
    const result = await this.foods.deleteOwned(userId, id);
    if (result === 'not_found') throw new NotFoundError('Food');
    if (result === 'in_use') {
      throw new ConflictError('This food is used in your diary or in a saved meal');
    }
  }
}
