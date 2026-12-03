import { Module } from '@nestjs/common';

import { ExercisesModule } from '../exercises/exercises.module.js';
import { UsersModule } from '../users/users.module.js';

import { WorkoutTemplatesController } from './workout-templates.controller.js';
import { WorkoutTemplatesRepository } from './workout-templates.repository.js';
import { WorkoutTemplatesService } from './workout-templates.service.js';

@Module({
  imports: [ExercisesModule, UsersModule],
  controllers: [WorkoutTemplatesController],
  providers: [WorkoutTemplatesService, WorkoutTemplatesRepository],
  exports: [WorkoutTemplatesService],
})
export class WorkoutTemplatesModule {}
