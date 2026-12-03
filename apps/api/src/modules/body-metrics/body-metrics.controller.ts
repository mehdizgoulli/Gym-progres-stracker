import type {
  BodyMetric,
  BodyMetricListQuery,
  BodyMetricTrend,
  BodyMetricTrendQuery,
  IdParam,
  Page,
  SaveBodyMetricsInput,
} from '@gym/shared';
import {
  bodyMetricListQuerySchema,
  bodyMetricTrendQuerySchema,
  idParamSchema,
  saveBodyMetricsSchema,
} from '@gym/shared';
import { Body, Controller, Delete, Get, HttpCode, Param, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AuthUser } from '../../common/auth/auth-user.js';
import { CurrentUser } from '../../common/auth/current-user.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';

import { BodyMetricsService } from './body-metrics.service.js';

@ApiTags('body-metrics')
@ApiBearerAuth()
@Controller('body-metrics')
export class BodyMetricsController {
  constructor(private readonly metrics: BodyMetricsService) {}

  // PUT: a day has one value per type, so sending it again replaces it.
  @Put()
  @ApiOperation({ summary: 'Save or correct the measurements of one day' })
  save(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(saveBodyMetricsSchema)) input: SaveBodyMetricsInput,
  ): Promise<BodyMetric[]> {
    return this.metrics.save(user.id, input);
  }

  @Get()
  @ApiOperation({ summary: 'Values of one type, newest first' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(bodyMetricListQuerySchema)) query: BodyMetricListQuery,
  ): Promise<Page<BodyMetric>> {
    return this.metrics.list(user.id, query);
  }

  @Get('latest')
  @ApiOperation({ summary: 'The most recent value of each type' })
  getLatest(@CurrentUser() user: AuthUser): Promise<BodyMetric[]> {
    return this.metrics.getLatest(user.id);
  }

  @Get('trend')
  @ApiOperation({ summary: 'Values of one type with their 7-day average' })
  getTrend(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(bodyMetricTrendQuerySchema)) query: BodyMetricTrendQuery,
  ): Promise<BodyMetricTrend> {
    return this.metrics.getTrend(user.id, query);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete one value' })
  delete(
    @CurrentUser() user: AuthUser,
    @Param(new ZodValidationPipe(idParamSchema)) { id }: IdParam,
  ): Promise<void> {
    return this.metrics.delete(user.id, id);
  }
}
