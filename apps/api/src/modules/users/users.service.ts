import { todayInTimezone } from '@gym/shared';
import type { UpdateProfileInput, UserProfile } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { UnauthorizedError, ValidationError } from '../../common/errors/domain-errors.js';
import { NutritionGoalsService } from '../nutrition-goals/nutrition-goals.service.js';

import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly nutritionGoals: NutritionGoalsService,
  ) {}

  async getProfile(userId: string): Promise<UserProfile> {
    return requireAccount(await this.users.findProfile(userId));
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    const profile = requireAccount(await this.users.updateProfile(userId, input));
    await this.nutritionGoals.recalculate(userId);
    return profile;
  }

  /** For logged days: "today" is the user's, not the server's. */
  async assertNotInFuture(userId: string, date: string): Promise<void> {
    const { timezone } = await this.getProfile(userId);
    if (date > todayInTimezone(timezone, new Date())) {
      throw new ValidationError([{ path: 'date', message: 'The date cannot be in the future' }]);
    }
  }
}

/** A valid token can outlive a deleted account by up to 15 minutes. */
function requireAccount(profile: UserProfile | null): UserProfile {
  if (!profile) throw new UnauthorizedError();
  return profile;
}
