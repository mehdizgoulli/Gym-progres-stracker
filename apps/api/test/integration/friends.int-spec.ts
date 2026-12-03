import {
  bodyMetricTrendSchema,
  foodLogDaySchema,
  friendRankingSchema,
  friendSchema,
  friendsOverviewSchema,
  problemDetailsSchema,
  sharingCategorySchema,
  sharingSettingsSchema,
  workoutSessionSchema,
} from '@gym/shared';
import type { FriendsOverview, SharingCategory } from '@gym/shared';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { FriendDataController } from '../../src/modules/friends/friend-data.controller.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { registerUser } from '../factories/auth.factory.js';
import { createFood } from '../factories/food.factory.js';
import { exerciseLog, sessionBody } from '../factories/session.factory.js';
import { createExercise } from '../factories/workout.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

const DATE = '2026-11-02';
const RANGE = 'from=2026-11-01&to=2026-11-30';
const NOBODY = '01936f0e-8c2b-7a3e-9c4d-5e6f7a8b9c0d';

interface Person {
  api: UserApi;
  id: string;
  email: string;
}

describe('Friends (integration)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let owner: Person;
  let viewer: Person;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetState(app);
    [owner, viewer] = [await createPerson(), await createPerson()];
  });

  afterAll(async () => {
    await app.close();
  });

  const createPerson = async (): Promise<Person> => {
    const { session } = await registerUser(app);
    const { id, email } = session.user;
    return { api: apiAs(app, session.accessToken), id, email };
  };
  const ask = (from: Person, to: Person) =>
    from.api.post('/friends/requests').send({ email: to.email });
  const overview = async (person: Person): Promise<FriendsOverview> =>
    friendsOverviewSchema.parse((await person.api.get('/friends').expect(200)).body);
  const accept = async (person: Person) => {
    const [incoming] = (await overview(person)).incoming;
    await person.api.post(`/friends/requests/${incoming?.id}/accept`).expect(204);
  };
  const befriend = async (a: Person, b: Person) => {
    await ask(a, b).expect(204);
    await accept(b);
  };
  const share = (person: Person, settings: Partial<Record<SharingCategory, boolean>>) =>
    person.api.patch('/friends/sharing').send(settings).expect(200);

  describe('relationships', () => {
    it('goes from request to friendship to nothing', async () => {
      await ask(viewer, owner).expect(204);
      expect((await overview(viewer)).outgoing).toMatchObject([{ email: owner.email }]);
      expect((await overview(owner)).incoming).toMatchObject([
        { userId: viewer.id, email: viewer.email },
      ]);

      await accept(owner);
      expect((await overview(viewer)).friends).toMatchObject([{ userId: owner.id }]);
      expect((await overview(owner)).friends).toMatchObject([{ userId: viewer.id }]);

      await owner.api.delete(`/friends/${viewer.id}`).expect(204);
      const nothing = { friends: [], incoming: [], outgoing: [], blocked: [] };
      expect(await overview(viewer)).toEqual(nothing);
      expect(await overview(owner)).toEqual(nothing);
    });

    it('does not reveal a name before the request is accepted', async () => {
      const res = await ask(viewer, owner).expect(204);
      const outgoing = await viewer.api.get('/friends').expect(200);
      const { displayName } = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
      expect(res.text + outgoing.text).not.toContain(displayName);
      expect(outgoing.text).not.toContain(owner.id);
    });

    it('accepts when both ask each other, even at the same moment', async () => {
      const responses = await Promise.all([ask(viewer, owner), ask(owner, viewer)]);
      expect(responses.map((res) => res.status)).toEqual([204, 204]);
      expect((await overview(viewer)).friends).toHaveLength(1);
      expect(await prisma.friendship.count()).toBe(1);
    });

    it('only lets the person who was asked accept', async () => {
      const stranger = await createPerson();
      await ask(viewer, owner).expect(204);
      const [pending] = (await overview(viewer)).outgoing;
      for (const person of [viewer, stranger]) {
        await person.api.post(`/friends/requests/${pending?.id}/accept`).expect(404);
      }
      await stranger.api.delete(`/friends/requests/${pending?.id}`).expect(404);
      expect((await overview(owner)).friends).toEqual([]);
    });

    it('lets one decline and the other withdraw', async () => {
      await ask(viewer, owner).expect(204);
      const [incoming] = (await overview(owner)).incoming;
      await owner.api.delete(`/friends/requests/${incoming?.id}`).expect(204);
      await ask(viewer, owner).expect(204);
      const [outgoing] = (await overview(viewer)).outgoing;
      await viewer.api.delete(`/friends/requests/${outgoing?.id}`).expect(204);
      expect((await overview(owner)).incoming).toEqual([]);
    });

    it('explains requests that make no sense', async () => {
      await ask(viewer, viewer).expect(400);
      const unknown = { ...owner, email: 'nobody@example.com' };
      await ask(viewer, unknown).expect(400);
      await befriend(viewer, owner);
      await ask(viewer, owner).expect(409);
      await ask(owner, viewer).expect(409);
    });

    it('a block ends everything, and looks like a missing account to the blocked person', async () => {
      await befriend(viewer, owner);
      await owner.api.post(`/friends/${viewer.id}/block`).expect(204);

      expect((await overview(owner)).blocked).toMatchObject([{ userId: viewer.id }]);
      expect(await overview(viewer)).toEqual({
        friends: [],
        incoming: [],
        outgoing: [],
        blocked: [],
      });
      const refused = problemDetailsSchema.parse((await ask(viewer, owner).expect(400)).body);
      const unknown = problemDetailsSchema.parse(
        (await ask(viewer, { ...owner, email: 'nobody@example.com' }).expect(400)).body,
      );
      expect(refused.errors).toEqual(unknown.errors);

      // Only the person who blocked can undo it.
      await viewer.api.delete(`/friends/${owner.id}/block`).expect(404);
      await viewer.api.post(`/friends/${owner.id}/block`).expect(404);
      await ask(owner, viewer).expect(409);
      await owner.api.delete(`/friends/${viewer.id}/block`).expect(204);
      await ask(viewer, owner).expect(204);
    });

    it('cannot block or unfriend strangers', async () => {
      await viewer.api.post(`/friends/${owner.id}/block`).expect(404);
      await viewer.api.delete(`/friends/${owner.id}`).expect(404);
    });

    it('limits how many emails one can try', async () => {
      const statuses: number[] = [];
      for (let i = 0; i < 11; i += 1) {
        statuses.push((await ask(viewer, { ...owner, email: `no${i}@example.com` })).status);
      }
      expect(statuses).toEqual([...Array<number>(10).fill(400), 429]);
    });
  });

  describe('sharing settings', () => {
    it('start private, and change one at a time', async () => {
      const read = async () =>
        sharingSettingsSchema.parse((await owner.api.get('/friends/sharing').expect(200)).body);
      const nothing = { workouts: false, bodyWeight: false, measurements: false, nutrition: false };
      expect(await read()).toEqual(nothing);
      await share(owner, { workouts: true });
      await share(owner, { nutrition: true });
      expect(await read()).toEqual({ ...nothing, workouts: true, nutrition: true });
      await owner.api.patch('/friends/sharing').send({ workouts: 'yes' }).expect(400);
    });

    it('ignore a userId in the body', async () => {
      await viewer.api
        .patch('/friends/sharing')
        .send({ userId: owner.id, workouts: true })
        .expect(200);
      expect((await owner.api.get('/friends/sharing')).body).toMatchObject({ workouts: false });
    });
  });

  describe('ranking', () => {
    const today = () => new Date().toISOString().slice(0, 10);
    const train = async (person: Person, date: string) => {
      const exercise = await createExercise(person.api);
      const body = sessionBody([exerciseLog(exercise.id, [60, 5])], { date });
      await person.api.post('/workout-sessions').send(body).expect(201);
    };
    const ranking = async (person: Person) => {
      const res = await person.api.get('/friends/ranking').expect(200);
      return friendRankingSchema
        .parse(res.body)
        .entries.map(({ userId, workoutCount }) => [userId, workoutCount]);
    };

    it('counts this week of oneself and of friends who share workouts, nobody else', async () => {
      const stranger = await createPerson();
      for (const person of [owner, owner, stranger]) await train(person, today());
      await train(owner, '2026-01-05');
      for (const person of [owner, stranger]) await share(person, { workouts: true });
      expect(await ranking(viewer)).toEqual([[viewer.id, 0]]);

      await ask(viewer, owner).expect(204);
      expect(await ranking(viewer)).toEqual([[viewer.id, 0]]);
      await accept(owner);
      expect(await ranking(viewer)).toEqual([
        [owner.id, 2],
        [viewer.id, 0],
      ]);

      await share(owner, { workouts: false, bodyWeight: true, measurements: true });
      expect(await ranking(viewer)).toEqual([[viewer.id, 0]]);
      await share(owner, { workouts: true });
      await owner.api.post(`/friends/${viewer.id}/block`).expect(204);
      expect(await ranking(viewer)).toEqual([[viewer.id, 0]]);
    });

    it('needs a login', async () => {
      await request(app.getHttpServer()).get('/api/v1/friends/ranking').expect(401);
    });
  });

  describe('data of a friend', () => {
    let sessionId: string;
    let exerciseId: string;

    beforeEach(async () => {
      exerciseId = (await createExercise(owner.api, { name: 'Secret move' })).id;
      const session = await owner.api
        .post('/workout-sessions')
        .send(
          sessionBody([exerciseLog(exerciseId, [60, 5])], { date: DATE, notes: 'Private thought' }),
        )
        .expect(201);
      sessionId = workoutSessionSchema.parse(session.body).id;

      const metrics = [
        { type: 'BODY_WEIGHT', value: 83.21 },
        { type: 'WAIST', value: 91.7 },
      ];
      await owner.api.put('/body-metrics').send({ date: DATE, metrics }).expect(200);
      await owner.api
        .patch('/users/me')
        .send({
          sex: 'MALE',
          birthDate: '1996-01-01',
          heightCm: 180,
          activityLevel: 'LIGHT',
          goal: 'CUT',
        })
        .expect(200);
      const food = await createFood(owner.api, 'Secret recipe');
      const items = [{ foodId: food.id, grams: 123 }];
      await owner.api.post('/food-log').send({ date: DATE, mealType: 'LUNCH', items }).expect(201);
    });

    /** Every endpoint that reads another user's data, by category. */
    const endpoints = (): Record<SharingCategory, string[]> => ({
      workouts: [
        '/workout-sessions',
        `/workout-sessions/${sessionId}`,
        '/progress/exercises',
        `/progress/strength?${RANGE}&exerciseId=${exerciseId}`,
        `/progress/volume?${RANGE}`,
        '/progress/records',
      ],
      bodyWeight: [`/body-weight?${RANGE}`],
      measurements: [`/measurements?${RANGE}&type=WAIST`],
      nutrition: [`/food-log?date=${DATE}`, `/nutrition-targets?date=${DATE}`],
    });
    const friendPath = (path: string) => `/friends/${owner.id}${path}`;
    const everything = { workouts: true, bodyWeight: true, measurements: true, nutrition: true };
    const statusesFor = async (person: Person) => {
      const statuses: Record<string, number> = {};
      for (const path of Object.values(endpoints()).flat()) {
        statuses[path] = (await person.api.get(friendPath(path))).status;
      }
      return statuses;
    };
    const expectAll = (statuses: Record<string, number>, status: number) => {
      expect(Object.entries(statuses).filter(([, actual]) => actual !== status)).toEqual([]);
    };

    it('covers every route of the friend data controller, and all of them only read', () => {
      const prototype = FriendDataController.prototype as unknown as Record<string, object>;
      const handlers = Object.getOwnPropertyNames(prototype).filter(
        (name) => name !== 'constructor',
      );
      const routes = handlers.map((name) => {
        const handler = prototype[name] ?? {};
        expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(RequestMethod.GET);
        return `/${String(Reflect.getMetadata(PATH_METADATA, handler))}`;
      });
      const tested = Object.values(endpoints())
        .flat()
        .map((path) => path.replace(/\?.*/, '').replace(sessionId, ':sessionId'));
      // A new endpoint must be added to the matrix above, under its category.
      expect(routes.sort()).toEqual(tested.sort());
    });

    it.each([
      ['a stranger', () => Promise.resolve()],
      [
        'someone who asked',
        async () => {
          await ask(viewer, owner).expect(204);
        },
      ],
      [
        'someone who was asked',
        async () => {
          await ask(owner, viewer).expect(204);
        },
      ],
      [
        'a former friend',
        async () => {
          await befriend(viewer, owner);
          await viewer.api.delete(`/friends/${owner.id}`).expect(204);
        },
      ],
      [
        'someone the owner blocked',
        async () => {
          await befriend(viewer, owner);
          await owner.api.post(`/friends/${viewer.id}/block`).expect(204);
        },
      ],
      [
        'someone who blocked the owner',
        async () => {
          await befriend(viewer, owner);
          await viewer.api.post(`/friends/${owner.id}/block`).expect(204);
        },
      ],
    ])('%s sees nothing, even if everything is shared', async (_name, relate) => {
      await share(owner, everything);
      await relate();
      expectAll(await statusesFor(viewer), 404);
      await viewer.api.get(`/friends/${owner.id}`).expect(404);
    });

    it('a friend sees nothing until something is shared', async () => {
      await befriend(viewer, owner);
      expectAll(await statusesFor(viewer), 404);
      const friend = await viewer.api.get(`/friends/${owner.id}`).expect(200);
      expect(friendSchema.parse(friend.body).sharing.workouts).toBe(false);
    });

    it.each(sharingCategorySchema.options)(
      'sharing only %s opens exactly that, and closing it works at once',
      async (category) => {
        await befriend(viewer, owner);
        await share(owner, { [category]: true });
        const statuses = await statusesFor(viewer);
        for (const [name, paths] of Object.entries(endpoints())) {
          for (const path of paths) {
            expect([path, statuses[path]]).toEqual([path, name === category ? 200 : 404]);
          }
        }
        await share(owner, { [category]: false });
        expectAll(await statusesFor(viewer), 404);
      },
    );

    it('is the same in both directions of the request', async () => {
      await befriend(owner, viewer);
      await share(owner, everything);
      expectAll(await statusesFor(viewer), 200);
    });

    it("sharing one's own data does not open the friend's", async () => {
      await befriend(viewer, owner);
      await share(viewer, everything);
      expectAll(await statusesFor(viewer), 404);
    });

    it('refuses in the same way whoever is asked about', async () => {
      await befriend(viewer, owner);
      const third = await createPerson();
      const bodies = await Promise.all(
        [owner.id, third.id, NOBODY, viewer.id].map(async (id) => {
          const res = await viewer.api.get(`/friends/${id}/workout-sessions`).expect(404);
          const { title, detail, status } = problemDetailsSchema.parse(res.body);
          return { title, detail, status };
        }),
      );
      expect(new Set(bodies.map((body) => JSON.stringify(body))).size).toBe(1);
    });

    it('shows the data itself, but no notes', async () => {
      await befriend(viewer, owner);
      await share(owner, everything);
      const session = await viewer.api.get(friendPath(`/workout-sessions/${sessionId}`));
      expect(workoutSessionSchema.parse(session.body)).toMatchObject({
        id: sessionId,
        notes: '',
        templateId: null,
        exercises: [{ exercise: { name: 'Secret move' }, sets: [{ weightKg: 60, reps: 5 }] }],
      });
      const weight = await viewer.api.get(friendPath(`/body-weight?${RANGE}`));
      expect(bodyMetricTrendSchema.parse(weight.body)).toMatchObject([{ value: 83.21 }]);
      const day = await viewer.api.get(friendPath(`/food-log?date=${DATE}`));
      expect(foodLogDaySchema.parse(day.body).entries).toMatchObject([
        { grams: 123, food: { name: 'Secret recipe' } },
      ]);
    });

    it('does not let body weight slip out through another category', async () => {
      await befriend(viewer, owner);
      await share(owner, { workouts: true, measurements: true, nutrition: true });
      const paths = Object.values(endpoints()).flat();
      const today = new Date().toISOString().slice(0, 10);
      paths.push(`/nutrition-targets?date=${today}`);
      for (const path of paths) {
        const res = await viewer.api.get(friendPath(path));
        expect(res.text).not.toContain('83.21');
      }
      const targets = await viewer.api.get(friendPath(`/nutrition-targets?date=${today}`));
      expect(Object.keys((targets.body as { targets: object }).targets).sort()).toEqual([
        'calories',
        'carbsG',
        'fatG',
        'proteinG',
      ]);
      await viewer.api.get(friendPath(`/measurements?${RANGE}&type=BODY_WEIGHT`)).expect(400);
    });

    it('never lets a friend write, through any path', async () => {
      await befriend(viewer, owner);
      await share(owner, everything);
      for (const path of Object.values(endpoints()).flat()) {
        for (const method of ['post', 'put', 'patch', 'delete'] as const) {
          const res = await viewer.api[method](friendPath(path)).send({});
          expect([method, path, res.status]).toEqual([method, path, 404]);
        }
      }
      // And the owner's own endpoints still refuse a friend.
      await viewer.api.get(`/workout-sessions/${sessionId}`).expect(404);
      await viewer.api.delete(`/workout-sessions/${sessionId}`).expect(404);
      await viewer.api
        .post('/food-log')
        .send({
          date: DATE,
          mealType: 'LUNCH',
          items: [{ foodId: exerciseId, grams: 1 }],
        })
        .expect(400);
    });

    it('requires authentication on every route', async () => {
      const server = request(app.getHttpServer());
      const own = ['', '/sharing', `/${owner.id}`];
      const paths = [
        ...own.map((path) => `/friends${path}`),
        ...Object.values(endpoints()).flat().map(friendPath),
      ];
      for (const path of paths) await server.get(`/api/v1${path}`).expect(401);
      await server.patch('/api/v1/friends/sharing').send({}).expect(401);
      await server.post('/api/v1/friends/requests').send({}).expect(401);
      await server.post(`/api/v1/friends/requests/${NOBODY}/accept`).expect(401);
      await server.delete(`/api/v1/friends/requests/${NOBODY}`).expect(401);
      await server.delete(`/api/v1/friends/${owner.id}`).expect(401);
      await server.post(`/api/v1/friends/${owner.id}/block`).expect(401);
      await server.delete(`/api/v1/friends/${owner.id}/block`).expect(401);
    });

    it('disappears with the account', async () => {
      await befriend(viewer, owner);
      await share(owner, everything);
      await prisma.user.delete({ where: { id: owner.id } });
      expect(await prisma.friendship.count()).toBe(0);
      expect(await prisma.sharingSettings.count()).toBe(0);
      expectAll(await statusesFor(viewer), 404);
    });
  });
});
