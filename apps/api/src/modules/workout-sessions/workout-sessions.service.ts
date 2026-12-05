import type {
  LastPerformance,
  LastPerformanceQuery,
  Page,
  PaginationQuery,
  ProgressRange,
  SaveWorkoutSessionInput,
  WorkoutSession,
  WorkoutSessionSummary,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../common/errors/domain-errors.js';
import { toPage } from '../../common/pagination/page.js';
import { ExercisesService } from '../exercises/exercises.service.js';
import { UsersService } from '../users/users.service.js';
import { WorkoutTemplatesService } from '../workout-templates/workout-templates.service.js';

import { WorkoutSessionsRepository } from './workout-sessions.repository.js';

@Injectable()
export class WorkoutSessionsService {
  constructor(
    private readonly sessions: WorkoutSessionsRepository,
    private readonly exercises: ExercisesService,
    private readonly templates: WorkoutTemplatesService,
    private readonly users: UsersService,
  ) {}

  async list(userId: string, query: PaginationQuery): Promise<Page<WorkoutSessionSummary>> {
    return toPage(await this.sessions.list(userId, query), query.limit);
  }

  async get(userId: string, id: string): Promise<WorkoutSession> {
    return requireSession(await this.sessions.find(userId, id));
  }

  /** Workouts per user in a range of dates. Callers must have checked access to these users. */
  countByUser(userIds: string[], range: ProgressRange): Promise<Map<string, number>> {
    return this.sessions.countByUser(userIds, range);
  }

  getLastPerformances(userId: string, query: LastPerformanceQuery): Promise<LastPerformance[]> {
    return this.sessions.findLastPerformances(userId, query);
  }

  async create(userId: string, input: SaveWorkoutSessionInput): Promise<WorkoutSession> {
    await this.assertValid(userId, input);
    // Throws 404 for a template of another user.
    if (input.templateId !== null) await this.templates.get(userId, input.templateId);
    return requireSession(await this.sessions.create(userId, input));
  }

  async replace(
    userId: string,
    id: string,
    input: SaveWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    await this.assertValid(userId, input);
    return requireSession(await this.sessions.replace(userId, id, input));
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.sessions.delete(userId, id))) throw new NotFoundError('WorkoutSession');
  }

  private async assertValid(userId: string, input: SaveWorkoutSessionInput): Promise<void> {
    await this.users.assertNotInFuture(userId, input.date);
    const exerciseIds = input.exercises.map((item) => item.exerciseId);
    if (!(await this.exercises.areAllVisible(userId, exerciseIds))) {
      throw new ValidationError([
        { path: 'exercises', message: 'One of these exercises no longer exists' },
      ]);
    }
  }
}

function requireSession(session: WorkoutSession | null): WorkoutSession {
  if (!session) throw new NotFoundError('WorkoutSession');
  return session;
}
