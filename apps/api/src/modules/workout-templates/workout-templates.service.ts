import { pickNextTemplate } from '@gym/shared';
import type {
  CreateWorkoutTemplateInput,
  NextWorkout,
  Page,
  PaginationQuery,
  TemplateExerciseInput,
  UpdateWorkoutTemplateInput,
  WorkoutTemplate,
  WorkoutTemplateSummary,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../common/errors/domain-errors.js';
import { toPage } from '../../common/pagination/page.js';
import { ExercisesService } from '../exercises/exercises.service.js';
import { UsersService } from '../users/users.service.js';

import { WorkoutTemplatesRepository } from './workout-templates.repository.js';

@Injectable()
export class WorkoutTemplatesService {
  constructor(
    private readonly templates: WorkoutTemplatesRepository,
    private readonly exercises: ExercisesService,
    private readonly users: UsersService,
  ) {}

  async list(userId: string, query: PaginationQuery): Promise<Page<WorkoutTemplateSummary>> {
    return toPage(await this.templates.list(userId, query), query.limit);
  }

  async getNext(userId: string): Promise<NextWorkout> {
    const [usages, today] = await Promise.all([
      this.templates.listUsage(userId),
      this.users.today(userId),
    ]);
    const usage = pickNextTemplate(usages, today);
    const template = usage && (await this.templates.find(userId, usage.id));
    return { next: template && { template, lastDoneOn: usage.lastDoneOn } };
  }

  async get(userId: string, id: string): Promise<WorkoutTemplate> {
    return requireTemplate(await this.templates.find(userId, id));
  }

  async create(userId: string, input: CreateWorkoutTemplateInput): Promise<WorkoutTemplate> {
    await this.assertExercisesVisible(userId, input.exercises);
    return this.templates.create(userId, input);
  }

  async update(
    userId: string,
    id: string,
    input: UpdateWorkoutTemplateInput,
  ): Promise<WorkoutTemplate> {
    if (input.exercises) await this.assertExercisesVisible(userId, input.exercises);
    return requireTemplate(await this.templates.update(userId, id, input));
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.templates.delete(userId, id))) throw new NotFoundError('WorkoutTemplate');
  }

  /** Without this, a template could expose another user's custom exercise by its id. */
  private async assertExercisesVisible(
    userId: string,
    items: TemplateExerciseInput[],
  ): Promise<void> {
    const ids = items.map((item) => item.exerciseId);
    if (await this.exercises.areAllVisible(userId, ids)) return;
    throw new ValidationError([
      { path: 'exercises', message: 'One of these exercises no longer exists' },
    ]);
  }
}

function requireTemplate(template: WorkoutTemplate | null): WorkoutTemplate {
  if (!template) throw new NotFoundError('WorkoutTemplate');
  return template;
}
