import { addDays, estimateOneRepMax, isoWeeksInRange, roundKg, startOfIsoWeek } from '@gym/shared';
import type {
  Exercise,
  ExerciseBestsList,
  ExerciseBestsQuery,
  Page,
  PaginationQuery,
  ProgressRange,
  RecordTimelineItem,
  StrengthTrend,
  StrengthTrendQuery,
  WeeklyVolume,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { toPage } from '../../common/pagination/page.js';

import { ProgressRepository } from './progress.repository.js';

const DAYS_TO_SUNDAY = 6;

@Injectable()
export class ProgressService {
  constructor(private readonly progress: ProgressRepository) {}

  getTrainedExercises(userId: string): Promise<Exercise[]> {
    return this.progress.findTrainedExercises(userId);
  }

  async getStrengthTrend(userId: string, query: StrengthTrendQuery): Promise<StrengthTrend> {
    const bestByDate = new Map<string, number>();
    for (const { date, weightKg, reps } of await this.progress.findDailyBestWeights(
      userId,
      query,
    )) {
      const e1rm = estimateOneRepMax(weightKg, reps) ?? 0;
      if (e1rm > (bestByDate.get(date) ?? 0)) bestByDate.set(date, e1rm);
    }
    return [...bestByDate].map(([date, e1rmKg]) => ({ date, e1rmKg }));
  }

  /** Widened to whole weeks: a first or last week cut in half would look like a drop. */
  async getWeeklyVolume(userId: string, range: ProgressRange): Promise<WeeklyVolume> {
    const rows = await this.progress.findWeeklyVolume(userId, {
      from: startOfIsoWeek(range.from),
      to: addDays(startOfIsoWeek(range.to), DAYS_TO_SUNDAY),
    });
    return isoWeeksInRange(range.from, range.to).map((weekStart) => {
      const ofWeek = rows.filter((row) => row.weekStart === weekStart);
      return {
        weekStart,
        totalKg: roundKg(ofWeek.reduce((sum, row) => sum + row.volumeKg, 0)),
        byMuscleGroup: Object.fromEntries(
          ofWeek.map((row) => [row.muscleGroup, roundKg(row.volumeKg)]),
        ),
      };
    });
  }

  getBests(userId: string, { exerciseIds }: ExerciseBestsQuery): Promise<ExerciseBestsList> {
    return this.progress.findBests(userId, exerciseIds);
  }

  async listRecords(userId: string, query: PaginationQuery): Promise<Page<RecordTimelineItem>> {
    return toPage(await this.progress.listRecords(userId, query), query.limit);
  }
}
