import { saveWorkoutSessionSchema, todayInTimezone } from '@gym/shared';
import type { FoodInput } from '@gym/shared';

import { AppConfig } from '../config/app-config.js';
import { parseEnv } from '../config/env.schema.js';
import { PasswordHasher } from '../modules/auth/password-hasher.js';
import { BodyMetricsRepository } from '../modules/body-metrics/body-metrics.repository.js';
import { FoodLogRepository } from '../modules/food-log/food-log.repository.js';
import { FoodsRepository } from '../modules/foods/foods.repository.js';
import { NutritionGoalsRepository } from '../modules/nutrition-goals/nutrition-goals.repository.js';
import { NutritionGoalsService } from '../modules/nutrition-goals/nutrition-goals.service.js';
import { WorkoutSessionsRepository } from '../modules/workout-sessions/workout-sessions.repository.js';
import { PrismaService } from '../prisma/prisma.service.js';

import { generateDemoBodyMetrics } from './demo-body-metrics.js';
import { generateDemoMeals } from './demo-meals.js';
import { generateDemoSessions } from './demo-sessions.js';

// Development only: (re)creates a demo account with months of training and measurements.
// Usage: pnpm --filter api seed:demo
const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'demo account only';
const TIMEZONE = 'Africa/Tunis';
const WEEKS = 26;
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

const env = parseEnv(process.env);
// The password is public, so this account must never exist on a reachable server.
if (env.NODE_ENV === 'production' || !LOCAL_HOSTS.includes(new URL(env.DATABASE_URL).hostname)) {
  throw new Error('The demo account can only be created in a local development database');
}

const prisma = new PrismaService(new AppConfig(env));
try {
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });
  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      displayName: 'Demo',
      passwordHash: await new PasswordHasher().hash(DEMO_PASSWORD),
      timezone: TIMEZONE,
      sex: 'MALE',
      birthDate: new Date('1996-05-14'),
      heightCm: 180,
      activityLevel: 'MODERATE',
      goal: 'MILD_CUT',
    },
  });
  const library = await prisma.exercise.findMany({ where: { ownerId: null } });
  const idByName = new Map(library.map((exercise) => [exercise.name, exercise.id]));

  const repository = new WorkoutSessionsRepository(prisma);
  const today = todayInTimezone(TIMEZONE, new Date());
  const sessions = generateDemoSessions(today, WEEKS);
  for (const { exercises, ...session } of sessions) {
    const input = saveWorkoutSessionSchema.parse({
      ...session,
      exercises: exercises.map(({ name, sets }) => ({ exerciseId: idByName.get(name), sets })),
    });
    await repository.create(user.id, input);
  }
  const bodyMetrics = new BodyMetricsRepository(prisma);
  for (const day of generateDemoBodyMetrics(today, WEEKS)) await bodyMetrics.save(user.id, day);
  await new NutritionGoalsService(new NutritionGoalsRepository(prisma)).recalculate(user.id);

  const foodLog = new FoodLogRepository(prisma);
  const foodsRepository = new FoodsRepository(prisma);
  const foodIds = new Map<string, string>();
  const demoFoodId = async (food: FoodInput) => {
    const id = foodIds.get(food.name) ?? (await foodsRepository.createCustom(user.id, food)).id;
    foodIds.set(food.name, id);
    return id;
  };
  for (const { date, mealType, foods } of generateDemoMeals(today)) {
    const items = [];
    for (const { grams, ...food } of foods) items.push({ foodId: await demoFoodId(food), grams });
    await foodLog.create(user.id, { date, mealType, items });
  }

  process.stdout.write(
    `${sessions.length} workouts created. Log in as ${DEMO_EMAIL} / ${DEMO_PASSWORD}\n`,
  );
} finally {
  await prisma.$disconnect();
}
