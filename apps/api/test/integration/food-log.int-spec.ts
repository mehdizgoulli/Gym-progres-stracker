import {
  foodInputSchema,
  foodLogDaySchema,
  foodLogEntrySchema,
  foodSchema,
  mealTemplateSchema,
  offProductSchema,
  pageSchema,
  problemDetailsSchema,
  recentFoodSchema,
} from '@gym/shared';
import type { FoodLogEntry, MealTemplate } from '@gym/shared';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { PrismaService } from '../../src/prisma/prisma.service.js';
import { registerUser } from '../factories/auth.factory.js';
import { createFood, foodBody } from '../factories/food.factory.js';
import { apiAs } from '../support/http.js';
import type { UserApi } from '../support/http.js';
import { createTestApp, resetState } from '../support/test-app.js';

const DATE = '2026-11-02';

describe('Foods, diary and saved meals (integration)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let alice: UserApi;
  let aliceId: string;
  let bob: UserApi;
  /** Stands in for Open Food Facts; the real one is never called. */
  const offFetch = vi.fn<typeof fetch>();

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetState(app);
    // The built-in basic foods stay, as in every real database.
    await prisma.food.deleteMany({ where: { source: 'OPEN_FOOD_FACTS' } });
    offFetch.mockReset().mockRejectedValue(new Error('Unexpected request'));
    vi.stubGlobal('fetch', offFetch);
    const { session } = await registerUser(app);
    aliceId = session.user.id;
    alice = apiAs(app, session.accessToken);
    bob = apiAs(app, (await registerUser(app)).session.accessToken);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  afterAll(async () => {
    await app.close();
  });

  const search = async (api: UserApi, query: object = {}) =>
    pageSchema(foodSchema).parse((await api.get('/foods').query(query).expect(200)).body).items;
  const names = async (api: UserApi, text?: string) =>
    (await search(api, { search: text })).map((food) => food.name);
  const logFood = async (
    api: UserApi,
    items: { foodId: string; grams: number }[],
    meal: object = {},
  ): Promise<FoodLogEntry[]> => {
    const body = { date: DATE, mealType: 'LUNCH', items, ...meal };
    return z
      .array(foodLogEntrySchema)
      .parse((await api.post('/food-log').send(body).expect(201)).body);
  };
  const getDay = async (api: UserApi, date = DATE) =>
    foodLogDaySchema.parse((await api.get('/food-log').query({ date }).expect(200)).body);
  const saveMeal = async (api: UserApi, items: object[], name = 'Usual lunch') =>
    mealTemplateSchema.parse(
      (await api.post('/meal-templates').send({ name, items }).expect(201)).body,
    );
  const listMeals = async (api: UserApi): Promise<MealTemplate[]> =>
    pageSchema(mealTemplateSchema).parse((await api.get('/meal-templates').expect(200)).body).items;
  const answerProduct = (product: object) => {
    offFetch.mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ product }))));
  };

  it('requires authentication on every route', async () => {
    const server = request(app.getHttpServer());
    const gets = [
      '/foods',
      '/foods/recent',
      '/foods/open-food-facts',
      '/food-log',
      '/meal-templates',
    ];
    for (const path of gets) await server.get(`/api/v1${path}`).expect(401);
    const posts = ['/foods', '/foods/import', '/food-log', '/meal-templates'];
    for (const path of posts) await server.post(`/api/v1${path}`).send({}).expect(401);
    await server.put(`/api/v1/foods/${aliceId}`).send({}).expect(401);
    await server.patch(`/api/v1/food-log/${aliceId}`).send({}).expect(401);
    await server.post(`/api/v1/meal-templates/${aliceId}/apply`).send({}).expect(401);
    for (const path of ['/foods', '/food-log', '/meal-templates']) {
      await server.delete(`/api/v1${path}/${aliceId}`).expect(401);
    }
  });

  describe('foods', () => {
    it('finds foods by words of name and brand, in any order', async () => {
      await alice
        .post('/foods')
        .send({ ...foodBody('Qweek yogurt 10%'), brand: 'Delice' })
        .expect(201);
      await createFood(alice, 'Qwark yogurt');
      expect(await names(alice, 'delice YOGURT')).toEqual(['Qweek yogurt 10%']);
      expect(await names(alice, 'yogurt qw')).toEqual(['Qwark yogurt', 'Qweek yogurt 10%']);
      expect(await names(alice, 'qw %')).toEqual(['Qweek yogurt 10%']);
    });

    it('starts with read-only basic foods that can be logged', async () => {
      const [rice] = await search(alice, { search: 'rice white cooked' });
      expect(rice).toMatchObject({ source: 'USDA', per100g: { kcal: 130, proteinG: 2.69 } });
      const id = rice?.id ?? '';
      await alice.put(`/foods/${id}`).send(foodBody('Hacked')).expect(404);
      await alice.delete(`/foods/${id}`).expect(404);
      await logFood(alice, [{ foodId: id, grams: 200 }]);
      expect((await getDay(alice)).totals.kcal).toBe(260);
    });

    it('only contains basic foods that the app would accept, with every value', async () => {
      const basics = await prisma.food.findMany({ where: { source: 'USDA' } });
      expect(basics.length).toBeGreaterThan(100);
      for (const { name, brand, kcal, proteinG, carbsG, fatG } of basics) {
        const per100g = {
          kcal: kcal.toNumber(),
          proteinG: proteinG?.toNumber(),
          carbsG: carbsG?.toNumber(),
          fatG: fatG?.toNumber(),
        };
        expect(foodInputSchema.parse({ name, brand, per100g })).toEqual({ name, brand, per100g });
      }
    });

    it('corrects a food, also for days already logged', async () => {
      const food = await createFood(alice, 'Rice', { kcal: 13 });
      await logFood(alice, [{ foodId: food.id, grams: 200 }]);
      await alice
        .put(`/foods/${food.id}`)
        .send(foodBody('Rice', { kcal: 130 }))
        .expect(200);
      expect((await getDay(alice)).totals.kcal).toBe(260);
    });

    it('deletes unused foods only', async () => {
      const [used, unused] = [await createFood(alice), await createFood(alice)];
      await logFood(alice, [{ foodId: used.id, grams: 1 }]);
      await alice.delete(`/foods/${used.id}`).expect(409);
      await alice.delete(`/foods/${unused.id}`).expect(204);
    });

    it('rejects impossible foods', async () => {
      for (const values of [
        { kcal: 901 },
        { kcal: -1 },
        { fatG: 101 },
        { proteinG: 60, carbsG: 60 },
      ]) {
        await alice.post('/foods').send(foodBody('X', values)).expect(400);
      }
    });

    it('suggests recent foods with the last portion, newest first', async () => {
      const [a, b] = [await createFood(alice, 'A'), await createFood(alice, 'B')];
      await logFood(alice, [{ foodId: a.id, grams: 50 }]);
      await logFood(alice, [{ foodId: b.id, grams: 80 }]);
      await logFood(alice, [{ foodId: a.id, grams: 62.5 }]);
      const res = await alice.get('/foods/recent').expect(200);
      const recent = z.array(recentFoodSchema).parse(res.body);
      expect(recent.map(({ food, lastGrams }) => [food.name, lastGrams])).toEqual([
        ['A', 62.5],
        ['B', 80],
      ]);
      expect((await bob.get('/foods/recent')).body).toEqual([]);
    });
  });

  describe('Open Food Facts', () => {
    const nutella = { product_name: 'Nutella', nutriments: { 'energy-kcal_100g': 539 } };

    it('searches, imports once, and then finds the product for everyone', async () => {
      const hits = [{ code: '3017620422003', product_name: 'Nutella', brands: ['xx:ferrero'] }];
      offFetch.mockResolvedValueOnce(new Response(JSON.stringify({ hits })));
      const found = await alice
        .get('/foods/open-food-facts')
        .query({ search: 'nutella' })
        .expect(200);
      const [product] = z.array(offProductSchema).parse(found.body);
      expect(product).toEqual({ code: '3017620422003', name: 'Nutella', brand: 'ferrero' });

      answerProduct(nutella);
      const first = await alice.post('/foods/import').send({ code: product?.code }).expect(200);
      const second = await bob.post('/foods/import').send({ code: product?.code }).expect(200);
      expect(second.body).toEqual(first.body);
      expect(foodSchema.parse(first.body)).toMatchObject({
        source: 'OPEN_FOOD_FACTS',
        per100g: { kcal: 539, proteinG: null },
      });
      expect(offFetch).toHaveBeenCalledTimes(2);
      expect(await names(bob, 'nutella')).toEqual(['Nutella']);
    });

    it('stores one row when two users import the same product at once', async () => {
      answerProduct(nutella);
      const responses = await Promise.all(
        [alice, bob].map((api) => api.post('/foods/import').send({ code: '1234' })),
      );
      expect(responses.map((res) => res.status)).toEqual([200, 200]);
      expect(responses[0]?.body).toEqual(responses[1]?.body);
    });

    it('keeps shared products read-only', async () => {
      answerProduct(nutella);
      const res = await alice.post('/foods/import').send({ code: '1234' }).expect(200);
      const { id } = foodSchema.parse(res.body);
      await alice.put(`/foods/${id}`).send(foodBody('Hacked')).expect(404);
      await alice.delete(`/foods/${id}`).expect(404);
      expect(await names(alice, 'nutella')).toEqual(['Nutella']);
    });

    it('explains unusable products and outages without leaking details', async () => {
      answerProduct({ product_name: 'Mystery', nutriments: {} });
      const unusable = await alice.post('/foods/import').send({ code: '1234' }).expect(400);
      expect(problemDetailsSchema.parse(unusable.body).errors?.[0]?.message).toMatch(/nutrition/);

      offFetch.mockImplementation(() =>
        Promise.resolve(new Response('secret stack trace', { status: 400 })),
      );
      const outage = await alice.post('/foods/import').send({ code: '1234' }).expect(503);
      expect(outage.text).toMatch(/does not answer/);
      expect(outage.text).not.toMatch(/secret/);
      await alice.post('/foods/import').send({ code: '../admin' }).expect(400);
    });

    it('limits how often one client can ask', async () => {
      const statuses: number[] = [];
      for (let i = 0; i < 9; i += 1) {
        const res = await alice.get('/foods/open-food-facts').query({ search: '**' });
        statuses.push(res.status);
      }
      expect(statuses).toEqual([...Array<number>(8).fill(200), 429]);
    });
  });

  describe('diary', () => {
    it('logs meals in order and adds up the day', async () => {
      const rice = await createFood(alice, 'Rice', {
        kcal: 130,
        proteinG: 2.7,
        carbsG: 28,
        fatG: 0.3,
      });
      const tuna = await createFood(alice, 'Tuna', {
        kcal: 116,
        proteinG: 26,
        carbsG: null,
        fatG: 1,
      });
      await logFood(alice, [
        { foodId: tuna.id, grams: 120 },
        { foodId: rice.id, grams: 250 },
      ]);
      await logFood(alice, [{ foodId: rice.id, grams: 62.5 }], { mealType: 'DINNER' });
      await logFood(alice, [{ foodId: rice.id, grams: 999 }], { date: '2026-11-03' });

      const day = await getDay(alice);
      expect(day.entries.map((entry) => [entry.mealType, entry.food.name, entry.grams])).toEqual([
        ['LUNCH', 'Tuna', 120],
        ['LUNCH', 'Rice', 250],
        ['DINNER', 'Rice', 62.5],
      ]);
      // 139.2 + 325 + 81.3 kcal; carbs of the tuna are unknown.
      expect(day.totals).toEqual({
        kcal: 545.5,
        proteinG: 39.7,
        carbsG: 87.5,
        fatG: 2.2,
        incomplete: ['carbsG'],
      });
    });

    it('keeps the order of a long meal', async () => {
      const foods = await Promise.all(Array.from({ length: 12 }, () => createFood(alice)));
      const items = foods.map((food) => ({ foodId: food.id, grams: 10 }));
      await logFood(alice, items);
      const ids = (await getDay(alice)).entries.map((entry) => entry.food.id);
      expect(ids).toEqual(foods.map((food) => food.id));
    });

    it('changes and removes a portion', async () => {
      const food = await createFood(alice);
      const [entry] = await logFood(alice, [{ foodId: food.id, grams: 100 }]);
      await alice.patch(`/food-log/${entry?.id}`).send({ grams: 250 }).expect(200);
      expect((await getDay(alice)).totals.kcal).toBe(250);
      await alice.delete(`/food-log/${entry?.id}`).expect(204);
      expect((await getDay(alice)).entries).toEqual([]);
    });

    it('rejects invalid input', async () => {
      const { id: foodId } = await createFood(alice);
      const valid = { date: DATE, mealType: 'LUNCH', items: [{ foodId, grams: 100 }] };
      for (const change of [
        { date: '2099-01-01' },
        { mealType: 'BRUNCH' },
        { items: [] },
        { items: [{ foodId, grams: 0 }] },
        { items: [{ foodId, grams: 5001 }] },
        { items: [{ foodId: aliceId, grams: 100 }] },
      ]) {
        await alice
          .post('/food-log')
          .send({ ...valid, ...change })
          .expect(400);
      }
      await alice.get('/food-log').expect(400);
      expect(await prisma.foodLog.count()).toBe(0);
    });
  });

  describe('saved meals', () => {
    it('copies a meal into any day, independent of the original', async () => {
      const food = await createFood(alice, 'Oats');
      const items = [{ foodId: food.id, grams: 80 }];
      const meal = await saveMeal(alice, items);
      const target = { date: DATE, mealType: 'BREAKFAST' };
      await alice.post(`/meal-templates/${meal.id}/apply`).send(target).expect(201);
      await alice.delete(`/meal-templates/${meal.id}`).expect(204);

      expect(await listMeals(alice)).toEqual([]);
      expect((await getDay(alice)).entries).toMatchObject([
        { mealType: 'BREAKFAST', grams: 80, food: { name: 'Oats' } },
      ]);
    });

    it('lists meals by name with their foods in order', async () => {
      const [a, b] = [await createFood(alice, 'A'), await createFood(alice, 'B')];
      await saveMeal(alice, [{ foodId: a.id, grams: 1 }], 'Second');
      await saveMeal(
        alice,
        [
          { foodId: b.id, grams: 2 },
          { foodId: a.id, grams: 1 },
        ],
        'First',
      );
      const meals = await listMeals(alice);
      expect(meals.map((meal) => [meal.name, meal.items.map((item) => item.food.name)])).toEqual([
        ['First', ['B', 'A']],
        ['Second', ['A']],
      ]);
    });
  });

  describe('isolation between users', () => {
    it('hides custom foods and refuses changes to or use of them', async () => {
      const secret = await createFood(alice, 'Secret recipe');
      expect(await names(bob, 'secret')).toEqual([]);
      await bob.put(`/foods/${secret.id}`).send(foodBody('Stolen')).expect(404);
      await bob.delete(`/foods/${secret.id}`).expect(404);

      const items = [{ foodId: secret.id, grams: 100 }];
      const log = await bob
        .post('/food-log')
        .send({ date: DATE, mealType: 'LUNCH', items })
        .expect(400);
      const meal = await bob.post('/meal-templates').send({ name: 'Spy', items }).expect(400);
      expect(log.text + meal.text).not.toMatch(/Secret/);
      expect(await names(alice, 'secret')).toEqual(['Secret recipe']);
    });

    it('hides diary and saved meals and returns 404 for changes to them', async () => {
      const food = await createFood(alice);
      const items = [{ foodId: food.id, grams: 100 }];
      const [entry] = await logFood(alice, items);
      const meal = await saveMeal(alice, items);

      expect((await getDay(bob)).entries).toEqual([]);
      expect(await listMeals(bob)).toEqual([]);
      await bob.patch(`/food-log/${entry?.id}`).send({ grams: 1 }).expect(404);
      await bob.delete(`/food-log/${entry?.id}`).expect(404);
      const target = { date: DATE, mealType: 'LUNCH' };
      await bob.post(`/meal-templates/${meal.id}/apply`).send(target).expect(404);
      await bob.delete(`/meal-templates/${meal.id}`).expect(404);

      expect((await getDay(alice)).entries).toEqual([entry]);
      expect(await listMeals(alice)).toEqual([meal]);
    });

    it('ignores a userId in the body', async () => {
      const food = await createFood(bob);
      await bob
        .post('/food-log')
        .send({
          userId: aliceId,
          date: DATE,
          mealType: 'LUNCH',
          items: [{ foodId: food.id, grams: 1 }],
        })
        .expect(201);
      expect((await getDay(alice)).entries).toEqual([]);
    });
  });

  it('deletes diary, meals and custom foods with the user, but not shared products', async () => {
    answerProduct({ product_name: 'Nutella', nutriments: { 'energy-kcal_100g': 539 } });
    const shared = foodSchema.parse(
      (await alice.post('/foods/import').send({ code: '1234' }).expect(200)).body,
    );
    const custom = await createFood(alice);
    const items = [custom, shared].map((food) => ({ foodId: food.id, grams: 10 }));
    await logFood(alice, items);
    await saveMeal(alice, items);

    await prisma.user.delete({ where: { id: aliceId } });
    expect(await prisma.foodLog.count()).toBe(0);
    expect(await prisma.mealTemplateItem.count()).toBe(0);
    expect(await names(bob, 'nutella')).toEqual(['Nutella']);
  });
});
