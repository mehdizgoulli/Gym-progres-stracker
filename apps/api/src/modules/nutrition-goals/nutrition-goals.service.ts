import { todayInTimezone } from '@gym/shared';
import type { NutritionGoalQuery, NutritionGoalStatus } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { UnauthorizedError } from '../../common/errors/domain-errors.js';

import { calculateGoal, missingRequirements } from './goal-requirements.js';
import { NutritionGoalsRepository } from './nutrition-goals.repository.js';

/** Depends on no other feature, so that users and body metrics can both trigger it. */
@Injectable()
export class NutritionGoalsService {
  constructor(private readonly goals: NutritionGoalsRepository) {}

  async getStatus(userId: string, query: NutritionGoalQuery): Promise<NutritionGoalStatus> {
    const inputs = await this.goals.findInputs(userId);
    if (!inputs) throw new UnauthorizedError();
    const today = todayInTimezone(inputs.timezone, new Date());
    return {
      goal: await this.goals.findValidOn(userId, query.date ?? today),
      missing: missingRequirements(inputs, today),
    };
  }

  /** Call after anything the targets depend on has changed. Takes effect today. */
  recalculate(userId: string): Promise<void> {
    return this.goals.recalculate(userId, (inputs) =>
      calculateGoal(inputs, todayInTimezone(inputs.timezone, new Date())),
    );
  }
}
