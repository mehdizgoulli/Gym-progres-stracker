import {
  exerciseSchema,
  nextWorkoutSchema,
  pageSchema,
  problemDetailsSchema,
  workoutTemplateSchema,
  workoutTemplateSummarySchema,
} from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { PrismaService } from '../../src/prisma/prisma.service.js';
import { registerUser } from '../factories/auth.factory.js';
import { exerciseLog, sessionBody } from '../factories/session.factory.js';
import { createExercise, createTemplate, templateItem } from '../factories/workout.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

describe('Workout templates (integration)', () => {
  let app: NestFastifyApplication;
  let alice: UserApi;
  let aliceId: string;
  let bob: UserApi;
  let globalIds: [string, string, string];

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetState(app);
    const { session } = await registerUser(app);
    aliceId = session.user.id;
    alice = apiAs(app, session.accessToken);
    bob = apiAs(app, (await registerUser(app)).session.accessToken);
    const res = await alice.get('/exercises').query({ limit: 3 }).expect(200);
    const ids = pageSchema(exerciseSchema)
      .parse(res.body)
      .items.map((item) => item.id);
    globalIds = ids as typeof globalIds;
  });

  afterAll(async () => {
    await app.close();
  });

  const path = (id: string) => `/workout-templates/${id}`;
  const getTemplate = async (api: UserApi, id: string) =>
    workoutTemplateSchema.parse((await api.get(path(id)).expect(200)).body);
  const exerciseIds = (template: { exercises: { exercise: { id: string } }[] }) =>
    template.exercises.map((item) => item.exercise.id);

  it('suggests whose turn it is, from the own templates and workouts only', async () => {
    const next = async (api: UserApi) =>
      nextWorkoutSchema.parse((await api.get('/workout-templates/next').expect(200)).body).next;
    const [push, pull] = [
      await createTemplate(alice, [globalIds[0]], 'Push'),
      await createTemplate(alice, [globalIds[1]], 'Pull'),
    ];
    expect(await next(bob)).toBeNull();
    expect(await next(alice)).toEqual({ template: push, lastDoneOn: null });

    const log = async (templateId: string, date: string) => {
      const body = sessionBody([exerciseLog(globalIds[0], [60, 5])], { templateId, date });
      await alice.post('/workout-sessions').send(body).expect(201);
    };
    const date = new Date().toISOString().slice(0, 10);
    await log(push.id, date);
    expect((await next(alice))?.template.id).toBe(pull.id);
    await log(pull.id, '2020-01-01');
    // Not used for years, so it is no longer part of the program.
    expect(await next(alice)).toMatchObject({ template: { id: push.id }, lastDoneOn: date });
  });

  it('requires authentication on every route', async () => {
    const server = request(app.getHttpServer());
    const url = `/api/v1/workout-templates/${aliceId}`;
    await server.get('/api/v1/workout-templates').expect(401);
    await server.post('/api/v1/workout-templates').send({}).expect(401);
    await server.get('/api/v1/workout-templates/next').expect(401);
    await server.get(url).expect(401);
    await server.patch(url).send({}).expect(401);
    await server.delete(url).expect(401);
  });

  it('creates a template with ordered exercises and targets', async () => {
    const custom = await createExercise(alice);
    const [first, second] = globalIds;
    const exercises = [templateItem(second, 5, 5), templateItem(custom.id), templateItem(first)];
    const res = await alice
      .post('/workout-templates')
      .send({ name: 'Push day', exercises })
      .expect(201);

    const saved = await getTemplate(alice, workoutTemplateSchema.parse(res.body).id);
    expect(saved.name).toBe('Push day');
    expect(exerciseIds(saved)).toEqual([second, custom.id, first]);
    expect(saved.exercises[0]).toMatchObject({ targetSets: 5, targetReps: 5 });
  });

  it('lists templates by name with their exercise count', async () => {
    await createTemplate(alice, [...globalIds], 'Pull');
    await createTemplate(alice, [globalIds[0]], 'Legs');
    const res = await alice.get('/workout-templates').query({ limit: 1 }).expect(200);
    const page = pageSchema(workoutTemplateSummarySchema).parse(res.body);
    expect(page.items).toMatchObject([{ name: 'Legs', exerciseCount: 1 }]);

    const next = await alice.get('/workout-templates').query({ cursor: page.nextCursor });
    expect(next.body).toMatchObject({
      items: [{ name: 'Pull', exerciseCount: 3 }],
      nextCursor: null,
    });
  });

  it('reorders, replaces and renames independently', async () => {
    const [a, b, c] = globalIds;
    const { id } = await createTemplate(alice, [a, b]);

    const reordered = { exercises: [templateItem(b), templateItem(c), templateItem(a)] };
    await alice.patch(path(id)).send(reordered).expect(200);
    await alice.patch(path(id)).send({ name: 'Renamed' }).expect(200);

    const saved = await getTemplate(alice, id);
    expect(saved.name).toBe('Renamed');
    expect(exerciseIds(saved)).toEqual([b, c, a]);
  });

  it('keeps one complete list when two saves happen at once', async () => {
    const [a, b, c] = globalIds;
    const { id } = await createTemplate(alice, [a]);
    const lists = [
      [a, b, c],
      [c, b],
    ];
    const responses = await Promise.all(
      lists.map((ids) =>
        alice.patch(path(id)).send({ exercises: ids.map((item) => templateItem(item)) }),
      ),
    );
    expect(responses.map((res) => res.status)).toEqual([200, 200]);
    expect(lists).toContainEqual(exerciseIds(await getTemplate(alice, id)));
  });

  it('rejects invalid targets, empty and duplicate lists', async () => {
    const [a] = globalIds;
    for (const exercises of [
      [],
      [templateItem(a), templateItem(a)],
      [templateItem(a, 0)],
      [templateItem(a, 3, 101)],
      [templateItem('not-a-uuid')],
    ]) {
      await alice.post('/workout-templates').send({ name: 'X', exercises }).expect(400);
    }
  });

  it("cannot use another user's custom exercise, nor learn anything about it", async () => {
    const secret = await createExercise(alice, { name: 'Secret move' });
    const body = { name: 'Spy', exercises: [templateItem(secret.id)] };
    const created = await bob.post('/workout-templates').send(body).expect(400);
    expect(problemDetailsSchema.parse(created.body).errors?.[0]?.path).toBe('exercises');
    expect(created.text).not.toContain('Secret');

    const own = await createTemplate(bob, [globalIds[0]]);
    await bob.patch(path(own.id)).send({ exercises: body.exercises }).expect(400);
    expect(exerciseIds(await getTemplate(bob, own.id))).toEqual([globalIds[0]]);
  });

  it("returns 404 for another user's template and leaves it unchanged", async () => {
    const template = await createTemplate(alice, [globalIds[0]]);

    await bob.get(path(template.id)).expect(404);
    const changes = { name: 'Stolen', exercises: [templateItem(globalIds[1])] };
    await bob.patch(path(template.id)).send(changes).expect(404);
    await bob.delete(path(template.id)).expect(404);
    expect((await bob.get('/workout-templates').expect(200)).body).toEqual({
      items: [],
      nextCursor: null,
    });
    expect(await getTemplate(alice, template.id)).toEqual(template);
  });

  it('ignores a userId in the body', async () => {
    const body = { name: 'Mine', userId: aliceId, exercises: [templateItem(globalIds[0])] };
    await bob.post('/workout-templates').send(body).expect(201);
    expect((await alice.get('/workout-templates')).body).toMatchObject({ items: [] });
  });

  it('deletes a template', async () => {
    const { id } = await createTemplate(alice, [globalIds[0]]);
    await alice.delete(path(id)).expect(204);
    await alice.get(path(id)).expect(404);
  });

  it('deleting a user removes their templates and custom exercises, not the library', async () => {
    const prisma = app.get(PrismaService);
    const custom = await createExercise(alice);
    await createTemplate(alice, [custom.id, globalIds[0]]);

    await prisma.user.delete({ where: { id: aliceId } });

    expect(await prisma.workoutTemplate.count()).toBe(0);
    expect(await prisma.templateExercise.count()).toBe(0);
    expect(await prisma.exercise.count({ where: { ownerId: { not: null } } })).toBe(0);
    expect(await prisma.exercise.count({ where: { id: globalIds[0] } })).toBe(1);
  });
});
