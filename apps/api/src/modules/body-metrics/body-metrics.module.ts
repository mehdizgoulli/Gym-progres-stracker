import { Module } from '@nestjs/common';

import { NutritionGoalsModule } from '../nutrition-goals/nutrition-goals.module.js';
import { UsersModule } from '../users/users.module.js';

import { BodyMetricsController } from './body-metrics.controller.js';
import { BodyMetricsRepository } from './body-metrics.repository.js';
import { BodyMetricsService } from './body-metrics.service.js';

@Module({
  imports: [UsersModule, NutritionGoalsModule],
  controllers: [BodyMetricsController],
  providers: [BodyMetricsService, BodyMetricsRepository],
  exports: [BodyMetricsService],
})
export class BodyMetricsModule {}
