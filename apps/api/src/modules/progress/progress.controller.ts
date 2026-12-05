import {
  exerciseBestsQuerySchema,
  paginationQuerySchema,
  progressRangeSchema,
  strengthTrendQuerySchema,
} from '@gym/shared';
import type {
  Exercise,
  ExerciseBestsList,
  ExerciseBestsQuery,
  Page,
  PaginationQuery,
  ProgressRange,
  RecordTimelineItem,
  StrengthTrend,
  StrengthTrendQuery,
  WeeklyVolume,
} from '@gym/shared';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { ProgressService } from './progress.service.js';

@ApiTags('progress')
@ApiBearerAuth()
@Controller('progress')
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get('exercises')
  @ApiOperation({ summary: 'Exercises that have a strength trend, most trained first' })
  getTrainedExercises(@CurrentUser() user: AuthUser): Promise<Exercise[]> {
    return this.progress.getTrainedExercises(user.id);
  }

  @Get('strength')
  @ApiOperation({ summary: 'Best estimated 1RM per training day for one exercise' })
  getStrengthTrend(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(strengthTrendQuerySchema)) query: StrengthTrendQuery,
  ): Promise<StrengthTrend> {
    return this.progress.getStrengthTrend(user.id, query);
  }

  @Get('volume')
  @ApiOperation({ summary: 'Training volume per week, total and per muscle group' })
  getWeeklyVolume(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(progressRangeSchema)) range: ProgressRange,
  ): Promise<WeeklyVolume> {
    return this.progress.getWeeklyVolume(user.id, range);
  }

  @Get('bests')
  @ApiOperation({ summary: 'Best values so far for the given exercises, to spot records live' })
  getBests(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(exerciseBestsQuerySchema)) query: ExerciseBestsQuery,
  ): Promise<ExerciseBestsList> {
    return this.progress.getBests(user.id, query);
  }

  @Get('records')
  @ApiOperation({ summary: 'Personal records, newest first' })
  listRecords(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: PaginationQuery,
  ): Promise<Page<RecordTimelineItem>> {
    return this.progress.listRecords(user.id, query);
  }
}
