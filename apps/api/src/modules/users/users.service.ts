import type { UpdateProfileInput, UserProfile } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { UnauthorizedError } from '../../common/errors/domain-errors.js';

import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async getProfile(userId: string): Promise<UserProfile> {
    return requireAccount(await this.users.findProfile(userId));
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    return requireAccount(await this.users.updateProfile(userId, input));
  }
}

/** A valid token can outlive a deleted account by up to 15 minutes. */
function requireAccount(profile: UserProfile | null): UserProfile {
  if (!profile) throw new UnauthorizedError();
  return profile;
}
