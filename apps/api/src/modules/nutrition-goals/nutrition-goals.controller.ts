import type { NutritionGoalQuery, NutritionGoalStatus } from '@gym/shared';
import { nutritionGoalQuerySchema } from '@gym/shared';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { NutritionGoalsService } from './nutrition-goals.service.js';

// Read only: goals are calculated when the profile or body weight changes.
@ApiTags('nutrition-goals')
@ApiBearerAuth()
@Controller('nutrition-goals')
export class NutritionGoalsController {
  constructor(private readonly goals: NutritionGoalsService) {}

  @Get('current')
  @ApiOperation({ summary: 'Targets in force on a day (today by default), and what is missing' })
  getStatus(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(nutritionGoalQuerySchema)) query: NutritionGoalQuery,
  ): Promise<NutritionGoalStatus> {
    return this.goals.getStatus(user.id, query);
  }
}
