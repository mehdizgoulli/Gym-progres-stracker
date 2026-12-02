import type {
  CreateExerciseInput,
  Exercise,
  ExerciseListQuery,
  IdParam,
  Page,
  UpdateExerciseInput,
} from '@gym/shared';
import {
  createExerciseSchema,
  exerciseListQuerySchema,
  idParamSchema,
  updateExerciseSchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { ExercisesService } from './exercises.service.js';

@ApiTags('exercises')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Get()
  @ApiOperation({ summary: 'Search the global library and your custom exercises' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(exerciseListQuerySchema)) query: ExerciseListQuery,
  ): Promise<Page<Exercise>> {
    return this.exercises.list(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a custom exercise' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createExerciseSchema)) input: CreateExerciseInput,
  ): Promise<Exercise> {
    return this.exercises.create(user.id, input);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a custom exercise' })
  update(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
    @Body(new ZodValidationPipe(updateExerciseSchema)) input: UpdateExerciseInput,
  ): Promise<Exercise> {
    return this.exercises.update(user.id, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a custom exercise that no template or workout uses' })
  delete(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.exercises.delete(user.id, id);
  }
}
