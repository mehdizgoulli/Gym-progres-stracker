import { Module } from '@nestjs/common';

import { NutritionGoalsModule } from '../nutrition-goals/nutrition-goals.module.js';

import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [NutritionGoalsModule],
  controllers: [UsersController],
  providers: [UsersService, UsersRepository],
  exports: [UsersService],
})
export class UsersModule {}
