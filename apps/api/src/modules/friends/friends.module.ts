import { Module } from '@nestjs/common';

import { BodyMetricsModule } from '../body-metrics/body-metrics.module.js';
import { FoodLogModule } from '../food-log/food-log.module.js';
import { NutritionGoalsModule } from '../nutrition-goals/nutrition-goals.module.js';
import { ProgressModule } from '../progress/progress.module.js';
import { UsersModule } from '../users/users.module.js';
import { WorkoutSessionsModule } from '../workout-sessions/workout-sessions.module.js';

import { FriendAccessPolicy } from './friend-access.policy.js';
import { FriendDataController } from './friend-data.controller.js';
import { FriendDataService } from './friend-data.service.js';
import { FriendsController } from './friends.controller.js';
import { FriendsRepository } from './friends.repository.js';
import { FriendsService } from './friends.service.js';

@Module({
  imports: [
    UsersModule,
    WorkoutSessionsModule,
    ProgressModule,
    BodyMetricsModule,
    FoodLogModule,
    NutritionGoalsModule,
  ],
  controllers: [FriendsController, FriendDataController],
  providers: [FriendsService, FriendDataService, FriendAccessPolicy, FriendsRepository],
})
export class FriendsModule {}
