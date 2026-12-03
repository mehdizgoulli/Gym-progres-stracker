import type {
  BodyMetric,
  BodyMetricListQuery,
  BodyMetricTrendQuery,
  DatedValue,
  SaveBodyMetricsInput,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { fromIsoDate, toIsoDate } from '../../common/dates/iso-date.js';
import { pageArgs } from '../../common/pagination/page.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const bodyMetricSelect = {
  id: true,
  type: true,
  date: true,
  value: true,
} satisfies Prisma.BodyMetricSelect;

type BodyMetricRow = Prisma.BodyMetricGetPayload<{ select: typeof bodyMetricSelect }>;

@Injectable()
export class BodyMetricsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Creates the values of a day, or overwrites those that already exist. */
  async save(userId: string, input: SaveBodyMetricsInput): Promise<BodyMetric[]> {
    const date = fromIsoDate(input.date);
    const rows = await this.prisma.$transaction(
      input.metrics.map(({ type, value }) =>
        this.prisma.bodyMetric.upsert({
          where: { userId_type_date: { userId, type, date } },
          create: { userId, type, date, value },
          update: { value },
          select: bodyMetricSelect,
        }),
      ),
    );
    return rows.map(toBodyMetric);
  }

  /** Newest first. May return one row more than the limit; see toPage(). */
  async list(userId: string, query: BodyMetricListQuery): Promise<BodyMetric[]> {
    const rows = await this.prisma.bodyMetric.findMany({
      where: { userId, type: query.type },
      orderBy: { date: 'desc' },
      select: bodyMetricSelect,
      ...pageArgs(query),
    });
    return rows.map(toBodyMetric);
  }

  /** The most recent value of each type the user has logged. */
  async findLatest(userId: string): Promise<BodyMetric[]> {
    // Prisma's `distinct` would load the whole history and filter it in memory.
    const rows = await this.prisma.$queryRaw<BodyMetricRow[]>`
      SELECT DISTINCT ON (type) id, type, date, value
      FROM body_metrics
      WHERE user_id = ${userId}::uuid
      ORDER BY type, date DESC`;
    return rows.map(toBodyMetric);
  }

  async findValues(userId: string, query: BodyMetricTrendQuery): Promise<DatedValue[]> {
    const rows = await this.prisma.bodyMetric.findMany({
      where: {
        userId,
        type: query.type,
        date: { gte: fromIsoDate(query.from), lte: fromIsoDate(query.to) },
      },
      orderBy: { date: 'asc' },
      select: { date: true, value: true },
    });
    return rows.map((row) => ({ date: toIsoDate(row.date), value: row.value.toNumber() }));
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.bodyMetric.deleteMany({ where: { id, userId } });
    return count > 0;
  }
}

function toBodyMetric(row: BodyMetricRow): BodyMetric {
  return { id: row.id, type: row.type, date: toIsoDate(row.date), value: row.value.toNumber() };
}
