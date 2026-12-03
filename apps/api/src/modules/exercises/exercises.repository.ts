import type {
  CreateExerciseInput,
  Exercise,
  ExerciseListQuery,
  UpdateExerciseInput,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import {
  FOREIGN_KEY_VIOLATION,
  UNIQUE_VIOLATION,
  isPrismaError,
} from '../../common/errors/prisma-errors.js';
import { pageArgs } from '../../common/pagination/page.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

import { exerciseSelect, toExercise } from './exercise.mapper.js';

/** The global library plus the user's own exercises, never anyone else's. */
const visibleTo = (userId: string): Prisma.ExerciseWhereInput => ({
  OR: [{ ownerId: null }, { ownerId: userId }],
});

@Injectable()
export class ExercisesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** May return one row more than the limit; see toPage(). */
  async list(userId: string, query: ExerciseListQuery): Promise<Exercise[]> {
    const rows = await this.prisma.exercise.findMany({
      where: {
        ...visibleTo(userId),
        muscleGroup: query.muscleGroup,
        name:
          query.search === undefined
            ? undefined
            : { contains: escapeLike(query.search), mode: 'insensitive' },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: exerciseSelect,
      ...pageArgs(query),
    });
    return rows.map(toExercise);
  }

  countVisible(userId: string, ids: string[]): Promise<number> {
    return this.prisma.exercise.count({ where: { ...visibleTo(userId), id: { in: ids } } });
  }

  async create(userId: string, input: CreateExerciseInput): Promise<Exercise | 'name_taken'> {
    try {
      const row = await this.prisma.exercise.create({
        data: {
          ownerId: userId,
          name: input.name,
          muscleGroup: input.muscleGroup,
          loadType: input.loadType,
        },
        select: exerciseSelect,
      });
      return toExercise(row);
    } catch (error) {
      if (isPrismaError(error, UNIQUE_VIOLATION)) return 'name_taken';
      throw error;
    }
  }

  /** Global exercises have no owner, so they never match and stay read-only. */
  async updateOwned(
    userId: string,
    id: string,
    input: UpdateExerciseInput,
  ): Promise<Exercise | 'name_taken' | null> {
    try {
      const [row] = await this.prisma.exercise.updateManyAndReturn({
        where: { id, ownerId: userId },
        data: { name: input.name, muscleGroup: input.muscleGroup, loadType: input.loadType },
        select: exerciseSelect,
      });
      return row ? toExercise(row) : null;
    } catch (error) {
      if (isPrismaError(error, UNIQUE_VIOLATION)) return 'name_taken';
      throw error;
    }
  }

  async deleteOwned(userId: string, id: string): Promise<'deleted' | 'not_found' | 'in_use'> {
    try {
      const { count } = await this.prisma.exercise.deleteMany({ where: { id, ownerId: userId } });
      return count > 0 ? 'deleted' : 'not_found';
    } catch (error) {
      if (isPrismaError(error, FOREIGN_KEY_VIOLATION)) return 'in_use';
      throw error;
    }
  }
}

/** Prisma parameterizes `contains` but leaves LIKE wildcards active. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
