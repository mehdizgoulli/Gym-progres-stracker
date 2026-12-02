import {
  exerciseSchema,
  lastPerformanceSchema,
  pageSchema,
  problemDetailsSchema,
  workoutSessionSchema,
  workoutSessionSummarySchema,
} from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { PrismaService } from '../../src/prisma/prisma.service.js';
import { registerUser } from '../factories/auth.factory.js';
import { exerciseLog, logSession, sessionBody } from '../factories/session.factory.js';
import { createExercise, createTemplate } from '../factories/workout.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

describe('Workout sessions (integration)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let alice: UserApi;
  let aliceId: string;
  let bob: UserApi;
  let bench: string;
  let squat: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetState(app);
    const { session } = await registerUser(app);
    aliceId = session.user.id;
    alice = apiAs(app, session.accessToken);
    bob = apiAs(app, (await registerUser(app)).session.accessToken);
    [bench, squat] = await Promise.all([
      libraryExercise('Barbell bench press'),
      libraryExercise('Barbell back squat'),
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await app.close();
  });

  const libraryExercise = async (name: string) => {
    const res = await alice.get('/exercises').query({ search: name });
    return pageSchema(exerciseSchema).parse(res.body).items[0]?.id ?? '';
  };
  const path = (id: string) => `/workout-sessions/${id}`;
  const getSession = async (api: UserApi, id: string) =>
    workoutSessionSchema.parse((await api.get(path(id)).expect(200)).body);
  const recordsOf = async (id: string) =>
    (await getSession(alice, id)).exercises.flatMap((item) => item.records);
  const replace = (id: string, ...exercises: object[]) =>
    alice.put(path(id)).send(sessionBody(exercises)).expect(200);

  it('requires authentication on every route', async () => {
    const server = request(app.getHttpServer());
    const base = '/api/v1/workout-sessions';
    await server.get(base).expect(401);
    await server.get(`${base}/last-performances`).expect(401);
    await server.post(base).send({}).expect(401);
    await server.get(`${base}/${aliceId}`).expect(401);
    await server.put(`${base}/${aliceId}`).send({}).expect(401);
    await server.delete(`${base}/${aliceId}`).expect(401);
  });

  describe('logging', () => {
    it('stores exercises and sets in order, with warm-ups left out of the volume', async () => {
      const sets = [
        { weightKg: 40, reps: 10, isWarmup: true },
        { weightKg: 61.23, reps: 8, rpe: 8.5 },
        { weightKg: 60, reps: 8 },
      ];
      const body = sessionBody([{ exerciseId: squat, sets }, exerciseLog(bench, [50, 10])], {
        notes: 'Felt good\nSlept well',
      });
      const res = await alice.post('/workout-sessions').send(body).expect(201);
      const saved = await getSession(alice, workoutSessionSchema.parse(res.body).id);

      expect(saved).toMatchObject({
        date: '2026-11-02',
        notes: 'Felt good\nSlept well',
        volumeKg: 1469.84,
        exercises: [
          {
            exercise: { id: squat },
            sets: [
              { weightKg: 40, isWarmup: true, rpe: null },
              { weightKg: 61.23, reps: 8, rpe: 8.5, isWarmup: false },
              { weightKg: 60 },
            ],
          },
          { exercise: { id: bench } },
        ],
      });
    });

    it('lists sessions newest first by training date, whatever the order they were logged', async () => {
      await logSession(alice, '2026-11-10', exerciseLog(bench, [60, 5]));
      await logSession(
        alice,
        '2026-11-20',
        exerciseLog(bench, [62.5, 5]),
        exerciseLog(squat, [80, 5]),
      );
      await logSession(alice, '2026-11-01', exerciseLog(bench, [50, 5]));

      const page = async (query: object) =>
        pageSchema(workoutSessionSummarySchema).parse(
          (await alice.get('/workout-sessions').query(query).expect(200)).body,
        );
      const first = await page({ limit: 2 });
      expect(first.items).toMatchObject([
        // Bench beats 60 × 5 in weight, e1RM and volume.
        { date: '2026-11-20', exerciseCount: 2, setCount: 2, volumeKg: 712.5, recordCount: 3 },
        { date: '2026-11-10', recordCount: 3 },
      ]);
      const second = await page({ limit: 2, cursor: first.nextCursor });
      expect(second).toMatchObject({
        items: [{ date: '2026-11-01', recordCount: 0 }],
        nextCursor: null,
      });
    });

    it('copies from a template without depending on it', async () => {
      const template = await createTemplate(alice, [bench]);
      const body = sessionBody([exerciseLog(bench, [60, 5])], { templateId: template.id });
      const res = await alice.post('/workout-sessions').send(body).expect(201);
      const { id, templateId } = workoutSessionSchema.parse(res.body);
      expect(templateId).toBe(template.id);

      await alice.delete(`/workout-templates/${template.id}`).expect(204);
      expect(await getSession(alice, id)).toMatchObject({ templateId: null, name: 'Push day' });
    });

    it("accepts today's date in the user's timezone, not the server's", async () => {
      // 23:30 UTC on 2 December is already 3 December in Tunis (the test users' timezone).
      vi.useFakeTimers({ now: new Date('2026-12-02T23:30:00Z'), toFake: ['Date'] });
      const { session } = await registerUser(app);
      const tunis = apiAs(app, session.accessToken);
      const log = exerciseLog(bench, [60, 5]);

      await tunis
        .post('/workout-sessions')
        .send(sessionBody([log], { date: '2026-12-03' }))
        .expect(201);
      const res = await tunis
        .post('/workout-sessions')
        .send(sessionBody([log], { date: '2026-12-04' }))
        .expect(400);
      expect(problemDetailsSchema.parse(res.body).errors?.[0]?.path).toBe('date');
    });

    it('rejects invalid input', async () => {
      const log = exerciseLog(bench, [60, 5]);
      for (const body of [
        sessionBody([]),
        sessionBody([exerciseLog(bench)]),
        sessionBody([log, log]),
        sessionBody([exerciseLog(bench, [-1, 5])]),
        sessionBody([exerciseLog(bench, [1001, 5])]),
        sessionBody([exerciseLog(bench, [60, 0])]),
        sessionBody([log], { name: '' }),
        sessionBody([log], { notes: 'x'.repeat(2001) }),
        sessionBody([log], { date: 'yesterday' }),
      ]) {
        await alice.post('/workout-sessions').send(body).expect(400);
      }
      expect(await prisma.workoutSession.count()).toBe(0);
    });
  });

  describe('records', () => {
    it('reports improvements with the set that achieved them, but no first-time baselines', async () => {
      const first = await logSession(alice, '2026-11-01', exerciseLog(bench, [100, 5]));
      expect(first.exercises[0]?.records).toEqual([]);

      const second = await logSession(alice, '2026-11-08', exerciseLog(bench, [90, 5], [102.5, 5]));
      const setId = second.exercises[0]?.sets[1]?.id;
      expect(second.exercises[0]?.records).toEqual([
        { type: 'MAX_WEIGHT_AT_REPS', setId, reps: 5, value: 102.5, previousValue: 100 },
        { type: 'BEST_E1RM', setId, reps: null, value: 119.58, previousValue: 116.67 },
        { type: 'BEST_SESSION_VOLUME', setId: null, reps: null, value: 962.5, previousValue: 500 },
      ]);
    });

    it('never counts warm-ups', async () => {
      await logSession(alice, '2026-11-01', exerciseLog(bench, [60, 5]));
      const sets = [
        { weightKg: 200, reps: 5, isWarmup: true },
        { weightKg: 50, reps: 5 },
      ];
      const next = await logSession(alice, '2026-11-08', { exerciseId: bench, sets });
      expect(next.exercises[0]?.records).toEqual([]);
    });

    it('moves the record when a mistake is corrected or deleted', async () => {
      const typo = await logSession(alice, '2026-11-02', exerciseLog(bench, [1000, 5]));
      const real = await logSession(alice, '2026-11-09', exerciseLog(bench, [105, 5]));
      expect(await recordsOf(real.id)).toEqual([]);

      await replace(typo.id, exerciseLog(bench, [100, 5]));
      expect(await recordsOf(real.id)).toHaveLength(3);

      await alice.delete(path(typo.id)).expect(204);
      expect(await recordsOf(real.id)).toEqual([]);
      expect(await prisma.personalRecord.count({ where: { sessionId: real.id } })).toBe(3);
    });

    it('recomputes later sessions when an older one is filled in afterwards', async () => {
      await logSession(alice, '2026-11-01', exerciseLog(bench, [100, 5]));
      const later = await logSession(alice, '2026-11-20', exerciseLog(bench, [105, 5]));
      expect(await recordsOf(later.id)).toHaveLength(3);

      const between = await logSession(alice, '2026-11-10', exerciseLog(bench, [110, 5]));
      expect(await recordsOf(between.id)).toHaveLength(3);
      expect(await recordsOf(later.id)).toEqual([]);
    });

    it('updates both exercises when an edit swaps one for the other', async () => {
      await logSession(
        alice,
        '2026-11-01',
        exerciseLog(bench, [100, 5]),
        exerciseLog(squat, [100, 5]),
      );
      const edited = await logSession(alice, '2026-11-02', exerciseLog(bench, [110, 5]));
      await replace(edited.id, exerciseLog(squat, [120, 5]));

      expect(await prisma.personalRecord.count({ where: { exerciseId: bench } })).toBe(3);
      expect(await recordsOf(edited.id)).toHaveLength(3);
    });

    it('stays consistent when sessions are saved at the same time', async () => {
      const weights = [60, 65, 70, 75, 80];
      await Promise.all(
        weights.map((kg, day) =>
          logSession(alice, `2026-11-0${day + 1}`, exerciseLog(bench, [kg, 5])),
        ),
      );
      const records = await prisma.personalRecord.findMany({
        where: { type: 'MAX_WEIGHT_AT_REPS' },
        orderBy: { achievedAt: 'asc' },
      });
      expect(records.map((r) => [r.previousValue?.toNumber(), r.value.toNumber()])).toEqual([
        [undefined, 60],
        [60, 65],
        [65, 70],
        [70, 75],
        [75, 80],
      ]);
    });

    it("is not influenced by other users' sessions", async () => {
      await logSession(bob, '2026-11-01', exerciseLog(bench, [200, 5]));
      await logSession(alice, '2026-11-01', exerciseLog(bench, [60, 5]));
      const next = await logSession(alice, '2026-11-02', exerciseLog(bench, [65, 5]));
      expect(next.exercises[0]?.records[0]).toMatchObject({ value: 65, previousValue: 60 });
    });
  });

  describe('last performance', () => {
    const last = async (api: UserApi, query: object) =>
      z
        .array(lastPerformanceSchema)
        .parse(
          (await api.get('/workout-sessions/last-performances').query(query).expect(200)).body,
        );

    it('finds the latest session per exercise, up to the given date', async () => {
      await logSession(
        alice,
        '2026-11-01',
        exerciseLog(bench, [60, 5]),
        exerciseLog(squat, [80, 5]),
      );
      await logSession(alice, '2026-11-08', exerciseLog(bench, [65, 5], [60, 8]));
      await logSession(alice, '2026-11-15', exerciseLog(bench, [70, 5]));

      const result = await last(alice, {
        exerciseIds: `${bench},${squat}`,
        onOrBefore: '2026-11-10',
      });
      const byId = new Map(result.map((item) => [item.exerciseId, item]));
      expect(byId.get(bench)).toMatchObject({
        date: '2026-11-08',
        sets: [{ weightKg: 65 }, { weightKg: 60, reps: 8 }],
      });
      expect(byId.get(squat)).toMatchObject({ date: '2026-11-01', sets: [{ weightKg: 80 }] });
    });

    it('can leave out the session being edited', async () => {
      await logSession(alice, '2026-11-01', exerciseLog(bench, [60, 5]));
      const edited = await logSession(alice, '2026-11-08', exerciseLog(bench, [65, 5]));
      const query = { exerciseIds: bench, onOrBefore: '2026-11-08', excludeSessionId: edited.id };
      expect(await last(alice, query)).toMatchObject([{ date: '2026-11-01' }]);
    });

    it("never returns another user's sets", async () => {
      await logSession(alice, '2026-11-01', exerciseLog(bench, [60, 5]));
      expect(await last(bob, { exerciseIds: bench, onOrBefore: '2026-12-01' })).toEqual([]);
    });

    it.each([{ exerciseIds: 'x' }, { onOrBefore: 'today' }, { exerciseIds: undefined }])(
      'rejects %j',
      async (query) => {
        const valid = { exerciseIds: bench, onOrBefore: '2026-11-01' };
        await alice
          .get('/workout-sessions/last-performances')
          .query({ ...valid, ...query })
          .expect(400);
      },
    );
  });

  describe('isolation between users', () => {
    it("returns 404 for another user's session and leaves it unchanged", async () => {
      const session = await logSession(alice, '2026-11-01', exerciseLog(bench, [60, 5]));
      await bob.get(path(session.id)).expect(404);
      await bob
        .put(path(session.id))
        .send(sessionBody([exerciseLog(squat, [1, 1])]))
        .expect(404);
      await bob.delete(path(session.id)).expect(404);
      expect((await bob.get('/workout-sessions')).body).toEqual({ items: [], nextCursor: null });
      expect(await getSession(alice, session.id)).toEqual(session);
    });

    it("cannot use another user's custom exercise or template", async () => {
      const secret = await createExercise(alice, { name: 'Secret move' });
      const template = await createTemplate(alice, [bench]);
      const withSecret = sessionBody([exerciseLog(secret.id, [60, 5])]);
      const own = await logSession(bob, '2026-11-01', exerciseLog(bench, [60, 5]));

      await bob.post('/workout-sessions').send(withSecret).expect(400);
      await bob.put(path(own.id)).send(withSecret).expect(400);
      await bob
        .post('/workout-sessions')
        .send(sessionBody([exerciseLog(bench, [60, 5])], { templateId: template.id }))
        .expect(404);
      expect(await getSession(bob, own.id)).toEqual(own);
    });

    it('ignores a userId in the body', async () => {
      const body = sessionBody([exerciseLog(bench, [60, 5])], { userId: aliceId });
      await bob.post('/workout-sessions').send(body).expect(201);
      expect((await alice.get('/workout-sessions')).body).toMatchObject({ items: [] });
    });
  });

  it('keeps an exercise with logged sets, and deletes everything with the user', async () => {
    const custom = await createExercise(alice);
    await logSession(alice, '2026-11-01', exerciseLog(custom.id, [60, 5]));
    await alice.delete(`/exercises/${custom.id}`).expect(409);

    await prisma.user.delete({ where: { id: aliceId } });
    expect(await prisma.setLog.count()).toBe(0);
    expect(await prisma.personalRecord.count()).toBe(0);
    expect(await prisma.exercise.count({ where: { id: custom.id } })).toBe(0);
  });
});
