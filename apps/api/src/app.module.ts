import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AccessTokenModule } from './common/auth/access-token.module.js';
import { JwtAuthGuard } from './common/auth/jwt-auth.guard.js';
import { ProblemDetailsFilter } from './common/filters/problem-details.filter.js';
import { AppConfig } from './config/app-config.js';
import { ConfigModule } from './config/config.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BodyMetricsModule } from './modules/body-metrics/body-metrics.module.js';
import { ExercisesModule } from './modules/exercises/exercises.module.js';
import { FoodLogModule } from './modules/food-log/food-log.module.js';
import { FoodsModule } from './modules/foods/foods.module.js';
import { FriendsModule } from './modules/friends/friends.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MealTemplatesModule } from './modules/meal-templates/meal-templates.module.js';
import { NutritionGoalsModule } from './modules/nutrition-goals/nutrition-goals.module.js';
import { ProgressModule } from './modules/progress/progress.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { WorkoutSessionsModule } from './modules/workout-sessions/workout-sessions.module.js';
import { WorkoutTemplatesModule } from './modules/workout-templates/workout-templates.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        errorMessage: 'Too many requests, try again later',
        throttlers: [{ ttl: config.get('THROTTLE_TTL_MS'), limit: config.get('THROTTLE_LIMIT') }],
      }),
    }),
    PrismaModule,
    AccessTokenModule,
    HealthModule,
    AuthModule,
    UsersModule,
    ExercisesModule,
    WorkoutTemplatesModule,
    WorkoutSessionsModule,
    ProgressModule,
    BodyMetricsModule,
    NutritionGoalsModule,
    FoodsModule,
    FoodLogModule,
    MealTemplatesModule,
    FriendsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Authenticated by default; opt out per route with @Public().
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class AppModule {}
