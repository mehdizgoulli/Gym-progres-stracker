import type {
  IdParam,
  LastPerformance,
  LastPerformanceQuery,
  Page,
  PaginationQuery,
  SaveWorkoutSessionInput,
  WorkoutSession,
  WorkoutSessionSummary,
} from '@gym/shared';
import {
  idParamSchema,
  lastPerformanceQuerySchema,
  paginationQuerySchema,
  saveWorkoutSessionSchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { WorkoutSessionsService } from './workout-sessions.service.js';

@ApiTags('workout-sessions')
@ApiBearerAuth()
@Controller('workout-sessions')
export class WorkoutSessionsController {
  constructor(private readonly sessions: WorkoutSessionsService) {}

  @Get()
  @ApiOperation({ summary: 'List your sessions, newest first' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: PaginationQuery,
  ): Promise<Page<WorkoutSessionSummary>> {
    return this.sessions.list(user.id, query);
  }

  // Declared before ':id', which would otherwise match it.
  @Get('last-performances')
  @ApiOperation({ summary: 'What you did last time for each given exercise' })
  getLastPerformances(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(lastPerformanceQuerySchema)) query: LastPerformanceQuery,
  ): Promise<LastPerformance[]> {
    return this.sessions.getLastPerformances(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a session with its sets and records' })
  get(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<WorkoutSession> {
    return this.sessions.get(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Log a session with all its sets' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(saveWorkoutSessionSchema)) input: SaveWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    return this.sessions.create(user.id, input);
  }

  // PUT, not PATCH: the logging grid always sends the whole session.
  @Put(':id')
  @ApiOperation({ summary: 'Replace a session and all its sets' })
  replace(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
    @Body(new ZodValidationPipe(saveWorkoutSessionSchema)) input: SaveWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    return this.sessions.replace(user.id, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a session and recompute records' })
  delete(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.sessions.delete(user.id, id);
  }
}
