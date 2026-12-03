import type {
  CreateFoodLogInput,
  FoodLogDay,
  FoodLogEntry,
  FoodLogQuery,
  IdParam,
  UpdateFoodLogInput,
} from '@gym/shared';
import {
  createFoodLogSchema,
  foodLogQuerySchema,
  idParamSchema,
  updateFoodLogSchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { FoodLogService } from './food-log.service.js';

@ApiTags('food-log')
@ApiBearerAuth()
@Controller('food-log')
export class FoodLogController {
  constructor(private readonly log: FoodLogService) {}

  @Get()
  @ApiOperation({ summary: 'Everything eaten on a day, with its totals' })
  getDay(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(foodLogQuerySchema)) query: FoodLogQuery,
  ): Promise<FoodLogDay> {
    return this.log.getDay(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Add foods to a meal' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createFoodLogSchema)) input: CreateFoodLogInput,
  ): Promise<FoodLogEntry[]> {
    return this.log.create(user.id, input);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change a portion' })
  update(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
    @Body(new ZodValidationPipe(updateFoodLogSchema)) input: UpdateFoodLogInput,
  ): Promise<FoodLogEntry> {
    return this.log.update(user.id, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a food from a day' })
  delete(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.log.delete(user.id, id);
  }
}
