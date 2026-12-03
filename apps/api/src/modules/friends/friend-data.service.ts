import type {
  BodyMetricTrend,
  Exercise,
  FoodLogDay,
  FoodLogQuery,
  FriendMeasurementQuery,
  FriendNutritionTargets,
  Page,
  PaginationQuery,
  ProgressRange,
  RecordTimelineItem,
  StrengthTrend,
  StrengthTrendQuery,
  WeeklyVolume,
  WorkoutSession,
  WorkoutSessionSummary,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { BodyMetricsService } from '../body-metrics/body-metrics.service.js';
import { FoodLogService } from '../food-log/food-log.service.js';
import { NutritionGoalsService } from '../nutrition-goals/nutrition-goals.service.js';
import { ProgressService } from '../progress/progress.service.js';
import { WorkoutSessionsService } from '../workout-sessions/workout-sessions.service.js';

import { FriendAccessPolicy } from './friend-access.policy.js';

/**
 * Read-only views of a friend's data. Every method starts with the access check for its category, then
 * uses the same service as the owner. Anything that belongs to another category, or is personal even
 * among friends, is removed here.
 */
@Injectable()
export class FriendDataService {
  constructor(
    private readonly access: FriendAccessPolicy,
    private readonly sessions: WorkoutSessionsService,
    private readonly progress: ProgressService,
    private readonly bodyMetrics: BodyMetricsService,
    private readonly foodLog: FoodLogService,
    private readonly nutritionGoals: NutritionGoalsService,
  ) {}

  async listSessions(
    viewerId: string,
    ownerId: string,
    query: PaginationQuery,
  ): Promise<Page<WorkoutSessionSummary>> {
    await this.access.assertCanView(viewerId, ownerId, 'workouts');
    return this.sessions.list(ownerId, query);
  }

  async getSession(viewerId: string, ownerId: string, sessionId: string): Promise<WorkoutSession> {
    await this.access.assertCanView(viewerId, ownerId, 'workouts');
    const session = await this.sessions.get(ownerId, sessionId);
    // Notes are written for oneself.
    return { ...session, notes: '', templateId: null };
  }

  async getTrainedExercises(viewerId: string, ownerId: string): Promise<Exercise[]> {
    await this.access.assertCanView(viewerId, ownerId, 'workouts');
    return this.progress.getTrainedExercises(ownerId);
  }

  async getStrengthTrend(
    viewerId: string,
    ownerId: string,
    query: StrengthTrendQuery,
  ): Promise<StrengthTrend> {
    await this.access.assertCanView(viewerId, ownerId, 'workouts');
    return this.progress.getStrengthTrend(ownerId, query);
  }

  async getWeeklyVolume(
    viewerId: string,
    ownerId: string,
    range: ProgressRange,
  ): Promise<WeeklyVolume> {
    await this.access.assertCanView(viewerId, ownerId, 'workouts');
    return this.progress.getWeeklyVolume(ownerId, range);
  }

  async listRecords(
    viewerId: string,
    ownerId: string,
    query: PaginationQuery,
  ): Promise<Page<RecordTimelineItem>> {
    await this.access.assertCanView(viewerId, ownerId, 'workouts');
    return this.progress.listRecords(ownerId, query);
  }

  async getBodyWeight(
    viewerId: string,
    ownerId: string,
    range: ProgressRange,
  ): Promise<BodyMetricTrend> {
    await this.access.assertCanView(viewerId, ownerId, 'bodyWeight');
    return this.bodyMetrics.getTrend(ownerId, { ...range, type: 'BODY_WEIGHT' });
  }

  async getMeasurement(
    viewerId: string,
    ownerId: string,
    query: FriendMeasurementQuery,
  ): Promise<BodyMetricTrend> {
    await this.access.assertCanView(viewerId, ownerId, 'measurements');
    return this.bodyMetrics.getTrend(ownerId, query);
  }

  async getFoodDay(viewerId: string, ownerId: string, query: FoodLogQuery): Promise<FoodLogDay> {
    await this.access.assertCanView(viewerId, ownerId, 'nutrition');
    return this.foodLog.getDay(ownerId, query);
  }

  async getNutritionTargets(
    viewerId: string,
    ownerId: string,
    { date }: FoodLogQuery,
  ): Promise<FriendNutritionTargets> {
    await this.access.assertCanView(viewerId, ownerId, 'nutrition');
    const { goal } = await this.nutritionGoals.getStatus(ownerId, { date });
    // Not the goal itself: it contains the body weight and what is missing in the profile.
    const targets = goal && {
      calories: goal.calories,
      proteinG: goal.proteinG,
      carbsG: goal.carbsG,
      fatG: goal.fatG,
    };
    return { targets };
  }
}
