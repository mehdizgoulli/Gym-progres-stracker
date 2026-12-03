import { exerciseSchema, pageSchema } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { registerUser } from '../factories/auth.factory.js';
import { createExercise, createTemplate, exerciseBody } from '../factories/workout.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

const exercisePage = pageSchema(exerciseSchema);

describe('Exercises (integration)', () => {
  let app: NestFastifyApplication;
  let alice: UserApi;
  let bob: UserApi;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetState(app);
    alice = apiAs(app, (await registerUser(app)).session.accessToken);
    bob = apiAs(app, (await registerUser(app)).session.accessToken);
  });

  afterAll(async () => {
    await app.close();
  });

  const list = async (api: UserApi, query: Record<string, unknown> = {}) =>
    exercisePage.parse((await api.get('/exercises').query(query).expect(200)).body);

  it('requires authentication on every route', async () => {
    const server = request(app.getHttpServer());
    const id = '01936f0e-8c2b-7a3e-9c4d-5e6f7a8b9c0d';
    await server.get('/api/v1/exercises').expect(401);
    await server.post('/api/v1/exercises').send(exerciseBody()).expect(401);
    await server.patch(`/api/v1/exercises/${id}`).send({}).expect(401);
    await server.delete(`/api/v1/exercises/${id}`).expect(401);
  });

  it('pages through the whole library once, without gaps or repeats', async () => {
    const all = await list(alice, { limit: 100 });
    expect(all.items.length).toBeGreaterThan(50);
    expect(all.nextCursor).toBeNull();

    const paged: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list(alice, { limit: 20, cursor });
      paged.push(...page.items.map((item) => item.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor !== undefined);
    expect(paged).toEqual(all.items.map((item) => item.id));
  });

  it('searches case-insensitively and filters by muscle group', async () => {
    const { items } = await list(alice, { search: 'BENCH', muscleGroup: 'CHEST' });
    expect(items.map((item) => item.name)).toContain('Barbell bench press');
    expect(items.every((item) => item.muscleGroup === 'CHEST' && /bench/i.test(item.name))).toBe(
      true,
    );
  });

  it('treats LIKE wildcards in the search as plain text', async () => {
    await createExercise(alice, { name: 'Squat 80% tempo' });
    expect((await list(alice, { search: '%' })).items.map((item) => item.name)).toEqual([
      'Squat 80% tempo',
    ]);
    expect((await list(alice, { search: '_' })).items).toEqual([]);
  });

  it.each([{ limit: 101 }, { limit: 0 }, { muscleGroup: 'NECK' }, { cursor: 'x' }])(
    'rejects query %j',
    async (query) => {
      await alice.get('/exercises').query(query).expect(400);
    },
  );

  it('creates, updates and deletes a custom exercise', async () => {
    const created = await createExercise(alice, { name: 'Landmine press' });
    expect(created.isCustom).toBe(true);

    const res = await alice.patch(`/exercises/${created.id}`).send({ muscleGroup: 'SHOULDERS' });
    expect(res.body).toEqual({ ...created, muscleGroup: 'SHOULDERS' });

    await alice.delete(`/exercises/${created.id}`).expect(204);
    expect((await list(alice, { search: 'Landmine' })).items).toEqual([]);
  });

  it('rejects a duplicate name for the same user only', async () => {
    await createExercise(alice, { name: 'Landmine press' });
    const other = await createExercise(alice);
    await alice
      .post('/exercises')
      .send(exerciseBody({ name: 'Landmine press' }))
      .expect(409);
    await alice.patch(`/exercises/${other.id}`).send({ name: 'Landmine press' }).expect(409);
    await createExercise(bob, { name: 'Landmine press' });
  });

  it.each([{ name: '' }, { name: 'x'.repeat(81) }, { muscleGroup: 'X' }, { loadType: null }])(
    'rejects body %j',
    async (body) => {
      await alice.post('/exercises').send(exerciseBody(body)).expect(400);
    },
  );

  it('keeps global exercises read-only', async () => {
    const [global] = (await list(alice, { limit: 1 })).items;
    await alice.patch(`/exercises/${global?.id}`).send({ name: 'Hacked' }).expect(404);
    await alice.delete(`/exercises/${global?.id}`).expect(404);
    expect((await list(alice, { limit: 1 })).items).toEqual([global]);
  });

  it("hides another user's exercise and returns 404 for changes to it", async () => {
    const secret = await createExercise(alice, { name: 'Secret move' });

    expect((await list(bob, { search: 'Secret' })).items).toEqual([]);
    await bob.patch(`/exercises/${secret.id}`).send({ name: 'Stolen' }).expect(404);
    await bob.delete(`/exercises/${secret.id}`).expect(404);
    expect((await list(alice, { search: 'Secret' })).items).toEqual([secret]);
  });

  it('ignores an owner given in the body', async () => {
    await alice
      .post('/exercises')
      .send(exerciseBody({ name: 'Mine', ownerId: null }))
      .expect(201);
    expect((await list(bob, { search: 'Mine' })).items).toEqual([]);
  });

  it('refuses to delete an exercise that a template uses', async () => {
    const exercise = await createExercise(alice);
    const template = await createTemplate(alice, [exercise.id]);
    await alice.delete(`/exercises/${exercise.id}`).expect(409);

    await alice.delete(`/workout-templates/${template.id}`).expect(204);
    await alice.delete(`/exercises/${exercise.id}`).expect(204);
  });
});
