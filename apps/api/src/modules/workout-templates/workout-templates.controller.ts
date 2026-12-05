import type {
  CreateWorkoutTemplateInput,
  IdParam,
  NextWorkout,
  Page,
  PaginationQuery,
  UpdateWorkoutTemplateInput,
  WorkoutTemplate,
  WorkoutTemplateSummary,
} from '@gym/shared';
import {
  createWorkoutTemplateSchema,
  idParamSchema,
  paginationQuerySchema,
  updateWorkoutTemplateSchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { WorkoutTemplatesService } from './workout-templates.service.js';

@ApiTags('workout-templates')
@ApiBearerAuth()
@Controller('workout-templates')
export class WorkoutTemplatesController {
  constructor(private readonly templates: WorkoutTemplatesService) {}

  @Get()
  @ApiOperation({ summary: 'List your templates' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: PaginationQuery,
  ): Promise<Page<WorkoutTemplateSummary>> {
    return this.templates.list(user.id, query);
  }

  // Declared before ':id', which would otherwise match it.
  @Get('next')
  @ApiOperation({ summary: 'The template whose turn it is' })
  getNext(@CurrentUser() user: AuthUser): Promise<NextWorkout> {
    return this.templates.getNext(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a template with its ordered exercises' })
  get(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<WorkoutTemplate> {
    return this.templates.get(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a template' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createWorkoutTemplateSchema)) input: CreateWorkoutTemplateInput,
  ): Promise<WorkoutTemplate> {
    return this.templates.create(user.id, input);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename a template or replace its exercise list' })
  update(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
    @Body(new ZodValidationPipe(updateWorkoutTemplateSchema)) input: UpdateWorkoutTemplateInput,
  ): Promise<WorkoutTemplate> {
    return this.templates.update(user.id, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a template' })
  delete(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.templates.delete(user.id, id);
  }
}
