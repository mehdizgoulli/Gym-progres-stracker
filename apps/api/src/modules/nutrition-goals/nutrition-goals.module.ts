import { Module } from '@nestjs/common';

import { NutritionGoalsController } from './nutrition-goals.controller.js';
import { NutritionGoalsRepository } from './nutrition-goals.repository.js';
import { NutritionGoalsService } from './nutrition-goals.service.js';

@Module({
  controllers: [NutritionGoalsController],
  providers: [NutritionGoalsService, NutritionGoalsRepository],
  exports: [NutritionGoalsService],
})
export class NutritionGoalsModule {}
