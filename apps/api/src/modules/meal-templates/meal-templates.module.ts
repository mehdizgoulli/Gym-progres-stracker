import { Module } from '@nestjs/common';

import { FoodLogModule } from '../food-log/food-log.module.js';
import { FoodsModule } from '../foods/foods.module.js';

import { MealTemplatesController } from './meal-templates.controller.js';
import { MealTemplatesRepository } from './meal-templates.repository.js';
import { MealTemplatesService } from './meal-templates.service.js';

@Module({
  imports: [FoodsModule, FoodLogModule],
  controllers: [MealTemplatesController],
  providers: [MealTemplatesService, MealTemplatesRepository],
})
export class MealTemplatesModule {}
