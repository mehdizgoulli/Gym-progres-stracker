import {
  addDays,
  bodyMetricSchema,
  bodyMetricTrendSchema,
  pageSchema,
  problemDetailsSchema,
} from '@gym/shared';
import type { BodyMetric } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { PrismaService } from '../../src/prisma/prisma.service.js';
import { registerUser } from '../factories/auth.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

const metricList = z.array(bodyMetricSchema);

describe('Body metrics (integration)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let alice: UserApi;
  let aliceId: string;
  let bob: UserApi;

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
  });

  afterAll(async () => {
    await app.close();
  });

  const save = async (api: UserApi, date: string, values: Record<string, number>) => {
    const metrics = Object.entries(values).map(([type, value]) => ({ type, value }));
    const res = await api.put('/body-metrics').send({ date, metrics }).expect(200);
    return metricList.parse(res.body);
  };
  const list = async (api: UserApi, query: object) =>
    pageSchema(bodyMetricSchema).parse(
      (await api.get('/body-metrics').query(query).expect(200)).body,
    );
  const weights = async (api: UserApi) => (await list(api, { type: 'BODY_WEIGHT' })).items;
  const trend = async (api: UserApi, query: object) =>
    bodyMetricTrendSchema.parse(
      (await api.get('/body-metrics/trend').query(query).expect(200)).body,
    );

  it('requires authentication on every route', async () => {
    const server = request(app.getHttpServer());
    await server.put('/api/v1/body-metrics').send({}).expect(401);
    await server.get('/api/v1/body-metrics').expect(401);
    await server.get('/api/v1/body-metrics/latest').expect(401);
    await server.get('/api/v1/body-metrics/trend').expect(401);
    await server.delete(`/api/v1/body-metrics/${aliceId}`).expect(401);
  });

  it('saves several measurements of a day and corrects them when sent again', async () => {
    const saved = await save(alice, '2026-11-01', { BODY_WEIGHT: 80.25, WAIST: 82.5 });
    expect(saved).toMatchObject([
      { type: 'BODY_WEIGHT', date: '2026-11-01', value: 80.25 },
      { type: 'WAIST', date: '2026-11-01', value: 82.5 },
    ]);

    const corrected = await save(alice, '2026-11-01', { BODY_WEIGHT: 79.9 });
    expect(corrected[0]?.id).toBe(saved[0]?.id);
    expect((await weights(alice)).map((item) => item.value)).toEqual([79.9]);
    expect((await list(alice, { type: 'WAIST' })).items).toEqual([saved[1]]);
  });

  it('keeps one value when the same day is saved twice at once', async () => {
    await Promise.all([80, 81, 82].map((kg) => save(alice, '2026-11-01', { BODY_WEIGHT: kg })));
    expect(await weights(alice)).toHaveLength(1);
  });

  it('pages newest first, whatever the order they were logged', async () => {
    await save(alice, '2026-11-02', { BODY_WEIGHT: 81 });
    await save(alice, '2026-11-03', { BODY_WEIGHT: 82 });
    await save(alice, '2026-11-01', { BODY_WEIGHT: 80 });

    const first = await list(alice, { type: 'BODY_WEIGHT', limit: 2 });
    const rest = await list(alice, { type: 'BODY_WEIGHT', limit: 2, cursor: first.nextCursor });
    expect(first.items.map((item) => item.value)).toEqual([82, 81]);
    expect(rest).toMatchObject({ items: [{ value: 80 }], nextCursor: null });
  });

  it('returns the latest value of each type', async () => {
    await save(alice, '2026-11-10', { BODY_WEIGHT: 79, WAIST: 81 });
    await save(alice, '2026-11-20', { BODY_WEIGHT: 78 });
    await save(alice, '2026-11-05', { BODY_WEIGHT: 90 });
    const res = await alice.get('/body-metrics/latest').expect(200);
    const latest = new Map(metricList.parse(res.body).map((item) => [item.type, item]));
    expect(latest.get('BODY_WEIGHT')).toMatchObject({ date: '2026-11-20', value: 78 });
    expect(latest.get('WAIST')).toMatchObject({ date: '2026-11-10', value: 81 });
    expect(latest.size).toBe(2);
  });

  it('smooths with the days before the range, without returning them', async () => {
    const values = [80, 81, 82, 83, 84, 85, 86, 87];
    for (const [day, kg] of values.entries()) {
      await save(alice, addDays('2026-11-01', day), { BODY_WEIGHT: kg });
    }
    const query = { type: 'BODY_WEIGHT', from: '2026-11-07', to: '2026-11-08' };
    expect(await trend(alice, query)).toEqual([
      { date: '2026-11-07', value: 86, average: 83 },
      { date: '2026-11-08', value: 87, average: 84 },
    ]);
  });

  it('rejects absurd, future and malformed input', async () => {
    const attempt = (date: string, ...metrics: object[]) =>
      alice.put('/body-metrics').send({ date, metrics }).expect(400);
    await attempt('2026-11-01', { type: 'BODY_WEIGHT', value: 8000 });
    await attempt('2026-11-01', { type: 'BODY_WEIGHT', value: -80 });
    await attempt('2026-11-01', { type: 'WAIST', value: 5 });
    await attempt('2026-11-01', { type: 'HEAD', value: 55 });
    await attempt('2026-11-01');
    const future = await attempt('2099-01-01', { type: 'BODY_WEIGHT', value: 80 });
    expect(problemDetailsSchema.parse(future.body).errors?.[0]?.path).toBe('date');
    expect(await prisma.bodyMetric.count()).toBe(0);

    await alice.get('/body-metrics').expect(400);
    const query = { type: 'BODY_WEIGHT', from: '2020-01-01', to: '2026-11-01' };
    await alice.get('/body-metrics/trend').query(query).expect(400);
  });

  describe('isolation between users', () => {
    let secret: BodyMetric | undefined;

    beforeEach(async () => {
      [secret] = await save(alice, '2026-11-01', { BODY_WEIGHT: 80 });
    });

    it('never shows or deletes the measurements of somebody else', async () => {
      const range = { type: 'BODY_WEIGHT', from: '2026-11-01', to: '2026-11-30' };
      expect(await weights(bob)).toEqual([]);
      expect(await trend(bob, range)).toEqual([]);
      expect((await bob.get('/body-metrics/latest')).body).toEqual([]);
      expect((await list(bob, { type: 'BODY_WEIGHT', cursor: secret?.id })).items).toEqual([]);
      await bob.delete(`/body-metrics/${secret?.id}`).expect(404);
      expect(await weights(alice)).toEqual([secret]);
    });

    it('saving the same day, or a foreign id, only touches your own', async () => {
      const metrics = [{ type: 'BODY_WEIGHT', value: 60, id: secret?.id, userId: aliceId }];
      await bob
        .put('/body-metrics')
        .send({ date: '2026-11-01', metrics, userId: aliceId })
        .expect(200);
      expect(await weights(alice)).toEqual([secret]);
      expect(await weights(bob)).toMatchObject([{ value: 60 }]);
    });
  });

  it('deletes one value, and everything with the user', async () => {
    const [weight] = await save(alice, '2026-11-01', { BODY_WEIGHT: 80, WAIST: 82 });
    await alice.delete(`/body-metrics/${weight?.id}`).expect(204);
    expect(await weights(alice)).toEqual([]);
    expect(await prisma.bodyMetric.count()).toBe(1);

    await prisma.user.delete({ where: { id: aliceId } });
    expect(await prisma.bodyMetric.count()).toBe(0);
  });
});
