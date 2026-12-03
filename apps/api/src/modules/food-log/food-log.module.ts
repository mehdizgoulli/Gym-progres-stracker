import { Module } from '@nestjs/common';

import { FoodsModule } from '../foods/foods.module.js';
import { UsersModule } from '../users/users.module.js';

import { FoodLogController } from './food-log.controller.js';
import { FoodLogRepository } from './food-log.repository.js';
import { FoodLogService } from './food-log.service.js';

@Module({
  imports: [FoodsModule, UsersModule],
  controllers: [FoodLogController],
  providers: [FoodLogService, FoodLogRepository],
  exports: [FoodLogService],
})
export class FoodLogModule {}
