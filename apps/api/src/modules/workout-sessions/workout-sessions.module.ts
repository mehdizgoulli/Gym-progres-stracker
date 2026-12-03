import { Module } from '@nestjs/common';

import { ExercisesModule } from '../exercises/exercises.module.js';
import { UsersModule } from '../users/users.module.js';
import { WorkoutTemplatesModule } from '../workout-templates/workout-templates.module.js';

import { WorkoutSessionsController } from './workout-sessions.controller.js';
import { WorkoutSessionsRepository } from './workout-sessions.repository.js';
import { WorkoutSessionsService } from './workout-sessions.service.js';

@Module({
  imports: [ExercisesModule, WorkoutTemplatesModule, UsersModule],
  controllers: [WorkoutSessionsController],
  providers: [WorkoutSessionsService, WorkoutSessionsRepository],
  exports: [WorkoutSessionsService],
})
export class WorkoutSessionsModule {}
