import type {
  ApplyMealTemplateInput,
  CreateMealTemplateInput,
  FoodLogEntry,
  IdParam,
  MealTemplate,
  Page,
  PaginationQuery,
} from '@gym/shared';
import {
  applyMealTemplateSchema,
  createMealTemplateSchema,
  idParamSchema,
  paginationQuerySchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { MealTemplatesService } from './meal-templates.service.js';

@ApiTags('meal-templates')
@ApiBearerAuth()
@Controller('meal-templates')
export class MealTemplatesController {
  constructor(private readonly templates: MealTemplatesService) {}

  @Get()
  @ApiOperation({ summary: 'List your saved meals' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: PaginationQuery,
  ): Promise<Page<MealTemplate>> {
    return this.templates.list(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Save a meal for later' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createMealTemplateSchema)) input: CreateMealTemplateInput,
  ): Promise<MealTemplate> {
    return this.templates.create(user.id, input);
  }

  @Post(':id/apply')
  @ApiOperation({ summary: 'Copy a saved meal into a day' })
  apply(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
    @Body(new ZodValidationPipe(applyMealTemplateSchema)) input: ApplyMealTemplateInput,
  ): Promise<FoodLogEntry[]> {
    return this.templates.apply(user.id, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a saved meal' })
  delete(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.templates.delete(user.id, id);
  }
}
