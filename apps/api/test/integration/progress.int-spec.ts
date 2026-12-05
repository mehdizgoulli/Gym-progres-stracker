import {
  addDays,
  exerciseBestsListSchema,
  exerciseSchema,
  isoWeeksInRange,
  pageSchema,
  recordTimelineItemSchema,
  strengthTrendSchema,
  trainedExercisesSchema,
  weeklyVolumeSchema,
  workoutSessionSummarySchema,
} from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { generateDemoSessions } from '../../src/cli/demo-sessions.js';
import { registerUser } from '../factories/auth.factory.js';
import { exerciseLog, logSession } from '../factories/session.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

const november = { from: '2026-11-01', to: '2026-11-30' };

describe('Progress (integration)', () => {
  let app: NestFastifyApplication;
  let alice: UserApi;
  let bob: UserApi;
  let bench: string;
  let squat: string;
  let pullUp: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetState(app);
    alice = apiAs(app, (await registerUser(app)).session.accessToken);
    bob = apiAs(app, (await registerUser(app)).session.accessToken);
    bench = await libraryExercise('Barbell bench press');
    squat = await libraryExercise('Barbell back squat');
    pullUp = await libraryExercise('Pull-up');
  });

  afterAll(async () => {
    await app.close();
  });

  const libraryExercise = async (name: string) => {
    const res = await alice.get('/exercises').query({ search: name, limit: 100 });
    const { items } = pageSchema(exerciseSchema).parse(res.body);
    return items.find((item) => item.name === name)?.id ?? '';
  };
  const get = async (api: UserApi, path: string, query: object = {}) =>
    (await api.get(`/progress/${path}`).query(query).expect(200)).body as unknown;
  const strength = async (api: UserApi, exerciseId: string, range = november) =>
    strengthTrendSchema.parse(await get(api, 'strength', { ...range, exerciseId }));
  const volume = async (api: UserApi, range = november) =>
    weeklyVolumeSchema.parse(await get(api, 'volume', range));
  const exercises = async (api: UserApi) =>
    trainedExercisesSchema.parse(await get(api, 'exercises'));

  it('requires authentication on every route', async () => {
    for (const path of ['exercises', 'strength', 'volume', 'records', 'bests']) {
      await request(app.getHttpServer()).get(`/api/v1/progress/${path}`).expect(401);
    }
  });

  it('gives the bests so far of the asked exercises, own sets only', async () => {
    await logSession(alice, '2026-11-02', exerciseLog(bench, [80, 5], [70, 8]));
    await logSession(alice, '2026-11-05', exerciseLog(bench, [82.5, 5]));
    await logSession(alice, '2026-11-06', exerciseLog(pullUp, [0, 10]));
    await logSession(bob, '2026-11-06', exerciseLog(bench, [200, 5]));
    const bests = async (api: UserApi, ids: string[]) =>
      exerciseBestsListSchema.parse(await get(api, 'bests', { exerciseIds: ids.join(',') }));

    expect(await bests(alice, [bench, squat, pullUp])).toEqual([
      { exerciseId: bench, e1rmKg: 96.25, weightByReps: { '5': 82.5, '8': 70 } },
    ]);
    expect(await bests(bob, [squat])).toEqual([]);
    await alice.get('/progress/bests').query({ exerciseIds: 'nope' }).expect(400);
  });

  it('gives the best e1RM per day, ignoring warm-ups and sets above 12 reps', async () => {
    await logSession(alice, '2026-11-02', {
      exerciseId: bench,
      sets: [
        { weightKg: 200, reps: 1, isWarmup: true },
        { weightKg: 100, reps: 5 }, // 116.67
        { weightKg: 90, reps: 10 }, // 120
        { weightKg: 95, reps: 13 },
      ],
    });
    // Two sessions on one day are one point.
    await logSession(alice, '2026-11-09', exerciseLog(bench, [100, 5]));
    await logSession(alice, '2026-11-09', exerciseLog(bench, [105, 5])); // 122.5
    await logSession(alice, '2026-10-31', exerciseLog(bench, [300, 1]));

    expect(await strength(alice, bench)).toEqual([
      { date: '2026-11-02', e1rmKg: 120 },
      { date: '2026-11-09', e1rmKg: 122.5 },
    ]);
  });

  it('sums whole Monday-to-Sunday weeks, with zeros for weeks off', async () => {
    const warmup = { weightKg: 40, reps: 10, isWarmup: true };
    await logSession(
      alice,
      '2026-11-08', // Sunday
      { exerciseId: bench, sets: [warmup, { weightKg: 100, reps: 5 }] },
      exerciseLog(squat, [120, 5], [120, 3]),
      exerciseLog(pullUp, [0, 10]),
    );
    await logSession(alice, '2026-11-09', exerciseLog(bench, [61.23, 10])); // Monday
    // Outside the requested days, but in the same week as the first of them.
    await logSession(alice, '2026-11-16', exerciseLog(bench, [50, 10]));

    expect(await volume(alice, { from: '2026-11-04', to: '2026-11-24' })).toEqual([
      { weekStart: '2026-11-02', totalKg: 1460, byMuscleGroup: { CHEST: 500, QUADS: 960 } },
      { weekStart: '2026-11-09', totalKg: 612.3, byMuscleGroup: { CHEST: 612.3 } },
      { weekStart: '2026-11-16', totalKg: 500, byMuscleGroup: { CHEST: 500 } },
      { weekStart: '2026-11-23', totalKg: 0, byMuscleGroup: {} },
    ]);
    const cutWeek = await volume(alice, { from: '2026-11-18', to: '2026-11-18' });
    expect(cutWeek).toMatchObject([{ weekStart: '2026-11-16', totalKg: 500 }]);
  });

  it('offers only exercises with a trend, most trained first', async () => {
    await logSession(
      alice,
      '2026-11-01',
      exerciseLog(squat, [100, 5]),
      exerciseLog(pullUp, [0, 8]),
    );
    await logSession(
      alice,
      '2026-11-02',
      exerciseLog(bench, [60, 5]),
      exerciseLog(squat, [100, 5]),
    );
    expect((await exercises(alice)).map((item) => item.id)).toEqual([squat, bench]);
  });

  it('lists records newest first, without baselines, in pages', async () => {
    const first = await logSession(alice, '2026-11-01', exerciseLog(bench, [100, 5]));
    const second = await logSession(alice, '2026-11-08', exerciseLog(bench, [105, 5]));
    const page = pageSchema(recordTimelineItemSchema);

    const all = page.parse(await get(alice, 'records'));
    expect(all.items).toHaveLength(3);
    expect(all.items.every((item) => item.sessionId === second.id)).toBe(true);
    expect(all.items.some((item) => item.sessionId === first.id)).toBe(false);
    expect(all.items.find((item) => item.type === 'MAX_WEIGHT_AT_REPS')).toMatchObject({
      date: '2026-11-08',
      exerciseName: 'Barbell bench press',
      reps: 5,
      value: 105,
      previousValue: 100,
    });

    const start = page.parse(await get(alice, 'records', { limit: 2 }));
    const rest = page.parse(await get(alice, 'records', { limit: 2, cursor: start.nextCursor }));
    expect([...start.items, ...rest.items]).toEqual(all.items);
  });

  it("never includes another user's training", async () => {
    await logSession(alice, '2026-11-02', exerciseLog(bench, [100, 5]));
    await logSession(alice, '2026-11-09', exerciseLog(bench, [105, 5]));

    expect(await strength(bob, bench)).toEqual([]);
    expect(await exercises(bob)).toEqual([]);
    expect((await volume(bob)).every((week) => week.totalKg === 0)).toBe(true);
    expect(await get(bob, 'records')).toEqual({ items: [], nextCursor: null });
    // A userId in the query is ignored, not honoured.
    expect(await get(bob, 'records', { userId: 'anyone' })).toEqual({
      items: [],
      nextCursor: null,
    });
  });

  it.each([
    { from: '2026-11-30', to: '2026-11-01' },
    { from: '2020-01-01', to: '2026-11-01' },
    { from: 'x', to: '2026-11-01' },
    {},
  ])('rejects range %j', async (range) => {
    await alice.get('/progress/volume').query(range).expect(400);
    await alice
      .get('/progress/strength')
      .query({ ...range, exerciseId: bench })
      .expect(400);
  });

  it('shows the right trends for months of realistic training', async () => {
    const today = '2026-11-29';
    const sessions = generateDemoSessions(today, 12);
    const ids = new Map<string, string>();
    for (const { date, exercises: logged } of sessions) {
      for (const { name } of logged) {
        if (!ids.has(name)) ids.set(name, await libraryExercise(name));
      }
      await logSession(
        alice,
        date,
        ...logged.map(({ name, sets }) => ({ exerciseId: ids.get(name), sets })),
      );
    }
    const range = { from: addDays(today, -12 * 7 + 1), to: today };

    const weeks = await volume(alice, range);
    expect(weeks.map((week) => week.weekStart)).toEqual(isoWeeksInRange(range.from, range.to));
    expect(weeks.filter((week) => week.totalKg === 0)).toHaveLength(1);

    // SQL and the shared volume function must agree on what counts.
    const list = await alice.get('/workout-sessions').query({ limit: 100 }).expect(200);
    const summaries = pageSchema(workoutSessionSummarySchema).parse(list.body).items;
    const fromSessions = summaries.reduce((sum, item) => sum + item.volumeKg, 0);
    expect(weeks.reduce((sum, week) => sum + week.totalKg, 0)).toBeCloseTo(fromSessions, 2);
    for (const week of weeks) {
      const groups = Object.values(week.byMuscleGroup).reduce((sum, kg) => sum + kg, 0);
      expect(groups).toBeCloseTo(week.totalKg, 2);
    }

    const trend = await strength(alice, ids.get('Barbell back squat') ?? '', range);
    expect(trend).toHaveLength(11);
    expect(trend.at(-1)?.e1rmKg).toBeGreaterThan(trend[0]?.e1rmKg ?? Infinity);
  });
});
