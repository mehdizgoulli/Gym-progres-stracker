import { TREND_WINDOW_DAYS, addDays, trailingAverage } from '@gym/shared';
import type {
  BodyMetric,
  BodyMetricListQuery,
  BodyMetricTrend,
  BodyMetricTrendQuery,
  Page,
  SaveBodyMetricsInput,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { NotFoundError } from '../../common/errors/domain-errors.js';
import { toPage } from '../../common/pagination/page.js';
import { NutritionGoalsService } from '../nutrition-goals/nutrition-goals.service.js';
import { UsersService } from '../users/users.service.js';

import { BodyMetricsRepository } from './body-metrics.repository.js';

@Injectable()
export class BodyMetricsService {
  constructor(
    private readonly metrics: BodyMetricsRepository,
    private readonly users: UsersService,
    private readonly nutritionGoals: NutritionGoalsService,
  ) {}

  async save(userId: string, input: SaveBodyMetricsInput): Promise<BodyMetric[]> {
    await this.users.assertNotInFuture(userId, input.date);
    const saved = await this.metrics.save(userId, input);
    if (saved.some((metric) => metric.type === 'BODY_WEIGHT')) {
      await this.nutritionGoals.recalculate(userId);
    }
    return saved;
  }

  async list(userId: string, query: BodyMetricListQuery): Promise<Page<BodyMetric>> {
    return toPage(await this.metrics.list(userId, query), query.limit);
  }

  getLatest(userId: string): Promise<BodyMetric[]> {
    return this.metrics.findLatest(userId);
  }

  async getTrend(userId: string, query: BodyMetricTrendQuery): Promise<BodyMetricTrend> {
    // The first days of the range need the values before it for a full average.
    const from = addDays(query.from, 1 - TREND_WINDOW_DAYS);
    const points = await this.metrics.findValues(userId, { ...query, from });
    const averages = trailingAverage(points);
    return points
      .map((point, index) => ({ ...point, average: averages[index] ?? point.value }))
      .filter((point) => point.date >= query.from);
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.metrics.delete(userId, id))) throw new NotFoundError('BodyMetric');
    await this.nutritionGoals.recalculate(userId);
  }
}
