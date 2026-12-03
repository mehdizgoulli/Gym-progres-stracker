import type {
  CreateExerciseInput,
  Exercise,
  ExerciseListQuery,
  Page,
  UpdateExerciseInput,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { ConflictError, NotFoundError } from '../../common/errors/domain-errors.js';
import { toPage } from '../../common/pagination/page.js';

import { ExercisesRepository } from './exercises.repository.js';

@Injectable()
export class ExercisesService {
  constructor(private readonly exercises: ExercisesRepository) {}

  async list(userId: string, query: ExerciseListQuery): Promise<Page<Exercise>> {
    return toPage(await this.exercises.list(userId, query), query.limit);
  }

  /** Whether the user may reference all of these (distinct) exercises. */
  async areAllVisible(userId: string, ids: string[]): Promise<boolean> {
    return (await this.exercises.countVisible(userId, ids)) === ids.length;
  }

  async create(userId: string, input: CreateExerciseInput): Promise<Exercise> {
    const result = await this.exercises.create(userId, input);
    if (result === 'name_taken') throw nameTaken();
    return result;
  }

  async update(userId: string, id: string, input: UpdateExerciseInput): Promise<Exercise> {
    const result = await this.exercises.updateOwned(userId, id, input);
    if (result === null) throw new NotFoundError('Exercise');
    if (result === 'name_taken') throw nameTaken();
    return result;
  }

  async delete(userId: string, id: string): Promise<void> {
    const result = await this.exercises.deleteOwned(userId, id);
    if (result === 'not_found') throw new NotFoundError('Exercise');
    if (result === 'in_use') {
      throw new ConflictError('This exercise is used in a template. Remove it there first.');
    }
  }
}

function nameTaken(): ConflictError {
  return new ConflictError('You already have an exercise with this name');
}
