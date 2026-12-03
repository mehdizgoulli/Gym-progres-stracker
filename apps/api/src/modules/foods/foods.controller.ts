import type {
  Food,
  FoodInput,
  FoodListQuery,
  IdParam,
  ImportFoodInput,
  OffProduct,
  OffSearchQuery,
  Page,
  RecentFood,
} from '@gym/shared';
import {
  foodInputSchema,
  foodListQuerySchema,
  idParamSchema,
  importFoodSchema,
  offSearchQuerySchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { FoodsService } from './foods.service.js';

/** Per IP, so that one user cannot use up the budget that all share at Open Food Facts. */
const OFF_ROUTE_LIMIT = { default: { ttl: 60_000, limit: 8 } };

@ApiTags('foods')
@ApiBearerAuth()
@Controller('foods')
export class FoodsController {
  constructor(private readonly foods: FoodsService) {}

  @Get()
  @ApiOperation({ summary: 'Search known products and your own foods' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(foodListQuerySchema)) query: FoodListQuery,
  ): Promise<Page<Food>> {
    return this.foods.list(user.id, query);
  }

  @Get('recent')
  @ApiOperation({ summary: 'Foods you logged last, with the portion you used' })
  getRecent(@CurrentUser() user: AuthUser): Promise<RecentFood[]> {
    return this.foods.getRecent(user.id);
  }

  @Get('open-food-facts')
  @Throttle(OFF_ROUTE_LIMIT)
  @ApiOperation({ summary: 'Search Open Food Facts. Not for search-as-you-type.' })
  searchOpenFoodFacts(
    @Query(new ZodValidationPipe(offSearchQuerySchema)) query: OffSearchQuery,
  ): Promise<OffProduct[]> {
    return this.foods.searchOpenFoodFacts(query);
  }

  @Post('import')
  @HttpCode(200)
  @Throttle(OFF_ROUTE_LIMIT)
  @ApiOperation({ summary: 'Get a product from Open Food Facts, with its nutrition values' })
  import(@Body(new ZodValidationPipe(importFoodSchema)) input: ImportFoodInput): Promise<Food> {
    return this.foods.importFromOpenFoodFacts(input);
  }

  @Post()
  @ApiOperation({ summary: 'Create your own food' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(foodInputSchema)) input: FoodInput,
  ): Promise<Food> {
    return this.foods.create(user.id, input);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Correct your own food, also for days already logged' })
  update(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
    @Body(new ZodValidationPipe(foodInputSchema)) input: FoodInput,
  ): Promise<Food> {
    return this.foods.update(user.id, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete your own food if it is not used' })
  delete(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.foods.delete(user.id, id);
  }
}
