import { Module } from '@nestjs/common';

import { UsersModule } from '../users/users.module.js';

import { BodyMetricsController } from './body-metrics.controller.js';
import { BodyMetricsRepository } from './body-metrics.repository.js';
import { BodyMetricsService } from './body-metrics.service.js';

@Module({
  imports: [UsersModule],
  controllers: [BodyMetricsController],
  providers: [BodyMetricsService, BodyMetricsRepository],
})
export class BodyMetricsModule {}
