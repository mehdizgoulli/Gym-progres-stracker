import type { UpdateProfileInput, UserProfile } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { fromIsoDate } from '../../common/dates/iso-date.js';
import { PrismaService } from '../../prisma/prisma.service.js';

import { toUserProfile, userProfileSelect } from './user-profile.mapper.js';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findProfile(userId: string): Promise<UserProfile | null> {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: userProfileSelect,
    });
    return row && toUserProfile(row);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile | null> {
    const [row] = await this.prisma.user.updateManyAndReturn({
      where: { id: userId },
      // Fields are mapped one by one so a future schema field cannot be mass-assigned.
      data: {
        displayName: input.displayName,
        sex: input.sex,
        birthDate:
          typeof input.birthDate === 'string' ? fromIsoDate(input.birthDate) : input.birthDate,
        heightCm: input.heightCm,
        timezone: input.timezone,
        unitSystem: input.unitSystem,
        activityLevel: input.activityLevel,
        goal: input.goal,
      },
      select: userProfileSelect,
    });
    return row ? toUserProfile(row) : null;
  }
}
