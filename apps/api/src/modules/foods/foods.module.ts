import { Module } from '@nestjs/common';

import { OpenFoodFactsModule } from '../open-food-facts/open-food-facts.module.js';

import { FoodsController } from './foods.controller.js';
import { FoodsRepository } from './foods.repository.js';
import { FoodsService } from './foods.service.js';

@Module({
  imports: [OpenFoodFactsModule],
  controllers: [FoodsController],
  providers: [FoodsService, FoodsRepository],
  exports: [FoodsService],
})
export class FoodsModule {}
