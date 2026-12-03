import type {
  BodyMetricTrend,
  Exercise,
  FoodLogDay,
  FoodLogQuery,
  FriendMeasurementQuery,
  FriendNutritionTargets,
  FriendParam,
  FriendSessionParam,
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
import {
  foodLogQuerySchema,
  friendMeasurementQuerySchema,
  friendParamSchema,
  friendSessionParamSchema,
  paginationQuerySchema,
  progressRangeSchema,
  strengthTrendQuerySchema,
} from '@gym/shared';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { FriendDataService } from './friend-data.service.js';

/**
 * Data of a friend. GET only, by design. The sub-paths match those of the owner's own endpoints, so the
 * web app can use the same code for both.
 */
@ApiTags('friends')
@ApiBearerAuth()
@Controller('friends/:friendId')
export class FriendDataController {
  constructor(private readonly data: FriendDataService) {}

  @Get('workout-sessions')
  @ApiOperation({ summary: "A friend's workouts" })
  listSessions(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: PaginationQuery,
  ): Promise<Page<WorkoutSessionSummary>> {
    return this.data.listSessions(user.id, friendId, query);
  }

  @Get('workout-sessions/:sessionId')
  @ApiOperation({ summary: "One of a friend's workouts, without the notes" })
  getSession(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendSessionParamSchema))
    { friendId, sessionId }: FriendSessionParam,
  ): Promise<WorkoutSession> {
    return this.data.getSession(user.id, friendId, sessionId);
  }

  @Get('progress/exercises')
  @ApiOperation({ summary: 'Exercises with a strength trend' })
  getTrainedExercises(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
  ): Promise<Exercise[]> {
    return this.data.getTrainedExercises(user.id, friendId);
  }

  @Get('progress/strength')
  @ApiOperation({ summary: 'Best estimated 1RM per training day' })
  getStrengthTrend(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(strengthTrendQuerySchema)) query: StrengthTrendQuery,
  ): Promise<StrengthTrend> {
    return this.data.getStrengthTrend(user.id, friendId, query);
  }

  @Get('progress/volume')
  @ApiOperation({ summary: 'Training volume per week' })
  getWeeklyVolume(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(progressRangeSchema)) range: ProgressRange,
  ): Promise<WeeklyVolume> {
    return this.data.getWeeklyVolume(user.id, friendId, range);
  }

  @Get('progress/records')
  @ApiOperation({ summary: 'Personal records, newest first' })
  listRecords(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: PaginationQuery,
  ): Promise<Page<RecordTimelineItem>> {
    return this.data.listRecords(user.id, friendId, query);
  }

  @Get('body-weight')
  @ApiOperation({ summary: 'Body weight with its 7-day average' })
  getBodyWeight(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(progressRangeSchema)) range: ProgressRange,
  ): Promise<BodyMetricTrend> {
    return this.data.getBodyWeight(user.id, friendId, range);
  }

  @Get('measurements')
  @ApiOperation({ summary: 'One kind of measurement, never body weight' })
  getMeasurement(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(friendMeasurementQuerySchema)) query: FriendMeasurementQuery,
  ): Promise<BodyMetricTrend> {
    return this.data.getMeasurement(user.id, friendId, query);
  }

  @Get('food-log')
  @ApiOperation({ summary: 'What a friend ate on a day' })
  getFoodDay(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(foodLogQuerySchema)) query: FoodLogQuery,
  ): Promise<FoodLogDay> {
    return this.data.getFoodDay(user.id, friendId, query);
  }

  @Get('nutrition-targets')
  @ApiOperation({ summary: 'Calories and macros a friend aims for on a day' })
  getNutritionTargets(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(friendParamSchema)) { friendId }: FriendParam,
    @Query(new ZodValidationPipe(foodLogQuerySchema)) query: FoodLogQuery,
  ): Promise<FriendNutritionTargets> {
    return this.data.getNutritionTargets(user.id, friendId, query);
  }
}
