import type {
  CreateWorkoutTemplateInput,
  PaginationQuery,
  TemplateExerciseInput,
  TemplateUsage,
  UpdateWorkoutTemplateInput,
  WorkoutTemplate,
  WorkoutTemplateSummary,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { toIsoDate } from '../../common/dates/iso-date.js';
import { pageArgs } from '../../common/pagination/page.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { exerciseSelect, toExercise } from '../exercises/exercise.mapper.js';

/** Far more than anyone trains with; keeps the query bounded. */
const USAGE_MAX = 200;

const templateSelect = {
  id: true,
  name: true,
  exercises: {
    orderBy: { position: 'asc' },
    select: { targetSets: true, targetReps: true, exercise: { select: exerciseSelect } },
  },
} satisfies Prisma.WorkoutTemplateSelect;

type TemplateRow = Prisma.WorkoutTemplateGetPayload<{ select: typeof templateSelect }>;

@Injectable()
export class WorkoutTemplatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** May return one row more than the limit; see toPage(). */
  async list(userId: string, query: PaginationQuery): Promise<WorkoutTemplateSummary[]> {
    const rows = await this.prisma.workoutTemplate.findMany({
      where: { userId },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, _count: { select: { exercises: true } } },
      ...pageArgs(query),
    });
    return rows.map(({ id, name, _count }) => ({ id, name, exerciseCount: _count.exercises }));
  }

  /** When each template was last used, oldest template first. */
  async listUsage(userId: string): Promise<TemplateUsage[]> {
    const rows = await this.prisma.workoutTemplate.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
      take: USAGE_MAX,
      select: {
        id: true,
        sessions: { orderBy: { date: 'desc' }, take: 1, select: { date: true } },
      },
    });
    return rows.map(({ id, sessions: [latest] }) => ({
      id,
      lastDoneOn: latest ? toIsoDate(latest.date) : null,
    }));
  }

  async find(userId: string, id: string): Promise<WorkoutTemplate | null> {
    const row = await this.prisma.workoutTemplate.findFirst({
      where: { id, userId },
      select: templateSelect,
    });
    return row && toTemplate(row);
  }

  async create(userId: string, input: CreateWorkoutTemplateInput): Promise<WorkoutTemplate> {
    const row = await this.prisma.workoutTemplate.create({
      data: {
        userId,
        name: input.name,
        exercises: { createMany: { data: toPositionedRows(input.exercises) } },
      },
      select: templateSelect,
    });
    return toTemplate(row);
  }

  update(
    userId: string,
    id: string,
    input: UpdateWorkoutTemplateInput,
  ): Promise<WorkoutTemplate | null> {
    return this.prisma.$transaction(async (tx) => {
      // Also locks the row, so two simultaneous saves cannot interleave their exercise lists.
      const { count } = await tx.workoutTemplate.updateMany({
        where: { id, userId },
        data: { name: input.name, updatedAt: new Date() },
      });
      if (count === 0) return null;

      if (input.exercises) {
        await tx.templateExercise.deleteMany({ where: { templateId: id } });
        await tx.templateExercise.createMany({
          data: toPositionedRows(input.exercises).map((row) => ({ ...row, templateId: id })),
        });
      }
      const row = await tx.workoutTemplate.findFirstOrThrow({
        where: { id, userId },
        select: templateSelect,
      });
      return toTemplate(row);
    });
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.workoutTemplate.deleteMany({ where: { id, userId } });
    return count > 0;
  }
}

function toPositionedRows(exercises: TemplateExerciseInput[]) {
  return exercises.map(({ exerciseId, targetSets, targetReps }, position) => ({
    exerciseId,
    targetSets,
    targetReps,
    position,
  }));
}

function toTemplate({ exercises, ...template }: TemplateRow): WorkoutTemplate {
  return {
    ...template,
    exercises: exercises.map(({ exercise, ...targets }) => ({
      ...targets,
      exercise: toExercise(exercise),
    })),
  };
}
