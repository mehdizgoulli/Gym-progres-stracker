import { nutritionGoalStatusSchema } from '@gym/shared';
import type { NutritionGoalStatus } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../src/prisma/prisma.service.js';
import { registerUser } from '../factories/auth.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

/** 30 years old on 3 December 2026. With 80 kg: BMR 1780, 2759 kcal used per day. */
const profile = {
  sex: 'MALE',
  birthDate: '1996-12-03',
  heightCm: 180,
  activityLevel: 'MODERATE',
  goal: 'MAINTAIN',
};

describe('Nutrition goals (integration)', () => {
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
    goToDay('2026-12-03');
    const { session } = await registerUser(app);
    aliceId = session.user.id;
    alice = apiAs(app, session.accessToken);
    bob = apiAs(app, (await registerUser(app)).session.accessToken);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await app.close();
  });

  const goToDay = (date: string, time = '12:00') => {
    vi.useFakeTimers({ now: new Date(`${date}T${time}:00Z`), toFake: ['Date'] });
  };
  /** Access tokens live 15 minutes, so each later day needs a new one. */
  const logInOn = async (date: string) => {
    goToDay(date);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: aliceId } });
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'correct horse battery' })
      .expect(200);
    alice = apiAs(app, (res.body as { accessToken: string }).accessToken);
  };
  const updateProfile = (api: UserApi, changes: object) =>
    api.patch('/users/me').send(changes).expect(200);
  const weigh = (api: UserApi, date: string, value: number) =>
    api
      .put('/body-metrics')
      .send({ date, metrics: [{ type: 'BODY_WEIGHT', value }] })
      .expect(200);
  const status = async (api: UserApi, query: object = {}): Promise<NutritionGoalStatus> =>
    nutritionGoalStatusSchema.parse(
      (await api.get('/nutrition-goals/current').query(query).expect(200)).body,
    );
  const goalCount = () => prisma.nutritionGoal.count({ where: { userId: aliceId } });

  it('requires authentication and a valid date', async () => {
    await request(app.getHttpServer()).get('/api/v1/nutrition-goals/current').expect(401);
    await alice.get('/nutrition-goals/current').query({ date: 'today' }).expect(400);
  });

  it('says what is missing, and calculates as soon as nothing is', async () => {
    expect(await status(alice)).toEqual({
      goal: null,
      missing: ['SEX', 'BIRTH_DATE', 'HEIGHT', 'ACTIVITY_LEVEL', 'GOAL', 'BODY_WEIGHT'],
    });
    await updateProfile(alice, profile);
    expect(await status(alice)).toEqual({ goal: null, missing: ['BODY_WEIGHT'] });

    await weigh(alice, '2026-12-03', 80);
    expect(await status(alice)).toEqual({
      missing: [],
      goal: {
        validFrom: '2026-12-03',
        calories: 2759,
        proteinG: 144,
        fatG: 77,
        carbsG: 373,
        bmrKcal: 1780,
        tdeeKcal: 2759,
        isRaisedToBmr: false,
        weightKg: 80,
        activityLevel: 'MODERATE',
        goal: 'MAINTAIN',
      },
    });
  });

  it('also works when the weight was logged before the profile', async () => {
    await weigh(alice, '2026-12-03', 80);
    await updateProfile(alice, profile);
    expect((await status(alice)).goal?.calories).toBe(2759);
  });

  it('changes today and keeps the past', async () => {
    await updateProfile(alice, profile);
    await weigh(alice, '2026-12-03', 80);

    await logInOn('2026-12-10');
    await weigh(alice, '2026-12-10', 78); // BMR 1760
    await updateProfile(alice, { goal: 'CUT' });

    expect((await status(alice)).goal).toMatchObject({
      validFrom: '2026-12-10',
      calories: 2182,
      goal: 'CUT',
    });
    expect((await status(alice, { date: '2026-12-09' })).goal).toMatchObject({
      validFrom: '2026-12-03',
      calories: 2759,
      goal: 'MAINTAIN',
    });
    expect((await status(alice, { date: '2026-12-02' })).goal).toBeNull();
    // Two changes on one day are one goal.
    expect(await goalCount()).toBe(2);
  });

  it('follows the latest weight only, also when it is corrected or deleted', async () => {
    await updateProfile(alice, profile);
    await weigh(alice, '2026-12-01', 90);
    const res = await weigh(alice, '2026-12-03', 80);
    await weigh(alice, '2026-12-02', 100);
    expect((await status(alice)).goal?.weightKg).toBe(80);

    await weigh(alice, '2026-12-03', 81);
    expect((await status(alice)).goal?.weightKg).toBe(81);

    const [latest] = res.body as { id: string }[];
    await alice.delete(`/body-metrics/${latest?.id}`).expect(204);
    expect((await status(alice)).goal?.weightKg).toBe(100);
    expect(await goalCount()).toBe(1);
  });

  it('does not start a new goal when nothing relevant changed', async () => {
    await updateProfile(alice, profile);
    await weigh(alice, '2026-12-03', 80);
    await logInOn('2026-12-05');
    await updateProfile(alice, { displayName: 'New name' });
    await weigh(alice, '2026-12-05', 80);
    expect((await status(alice)).goal?.validFrom).toBe('2026-12-03');
  });

  it('keeps the last goal, but reports the gap, when data is removed', async () => {
    await updateProfile(alice, profile);
    await weigh(alice, '2026-12-03', 80);
    await updateProfile(alice, { heightCm: null });
    expect(await status(alice)).toMatchObject({ goal: { calories: 2759 }, missing: ['HEIGHT'] });
  });

  it('raises the target to the energy used at rest', async () => {
    await updateProfile(alice, { ...profile, activityLevel: 'SEDENTARY', goal: 'CUT' });
    await weigh(alice, '2026-12-03', 80);
    expect((await status(alice)).goal).toMatchObject({ calories: 1780, isRaisedToBmr: true });
  });

  it('calculates nothing for minors', async () => {
    await updateProfile(alice, { ...profile, birthDate: '2010-01-01' });
    await weigh(alice, '2026-12-03', 60);
    expect(await status(alice)).toEqual({ goal: null, missing: ['ADULT_AGE'] });
  });

  it("starts goals on the user's day, and survives travelling west", async () => {
    goToDay('2026-12-03', '23:30'); // 4 December in Tunis, 3 December in New York
    const { session } = await registerUser(app);
    alice = apiAs(app, session.accessToken);
    await updateProfile(alice, profile);
    await weigh(alice, '2026-12-03', 80);
    expect((await status(alice)).goal?.validFrom).toBe('2026-12-04');

    await updateProfile(alice, { timezone: 'America/New_York', goal: 'CUT' });
    expect((await status(alice)).goal).toMatchObject({ validFrom: '2026-12-03', goal: 'CUT' });
    expect((await status(alice, { date: '2026-12-04' })).goal?.goal).toBe('CUT');
  });
  it('ends with the latest weight when several are saved at once', async () => {
    await updateProfile(alice, profile);
    await Promise.all(
      ['2026-12-01', '2026-12-02', '2026-12-03'].map((date, index) =>
        weigh(alice, date, 70 + index * 5),
      ),
    );
    expect((await status(alice)).goal?.weightKg).toBe(80);
  });

  it('keeps users apart and deletes goals with the user', async () => {
    await updateProfile(alice, profile);
    await weigh(alice, '2026-12-03', 80);
    expect((await status(bob, { userId: aliceId })).goal).toBeNull();
    await updateProfile(bob, { ...profile, goal: 'BULK' });
    await weigh(bob, '2026-12-03', 100);
    expect((await status(alice)).goal).toMatchObject({ weightKg: 80, goal: 'MAINTAIN' });

    await prisma.user.delete({ where: { id: aliceId } });
    expect(await goalCount()).toBe(0);
  });
});
