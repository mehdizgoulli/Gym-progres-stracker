import {
  createWorkoutTemplateSchema,
  saveWorkoutSessionSchema,
  todayInTimezone,
} from '@gym/shared';
import type { FoodInput } from '@gym/shared';

import { AppConfig } from '../config/app-config.js';
import { parseEnv } from '../config/env.schema.js';
import { PasswordHasher } from '../modules/auth/password-hasher.js';
import { BodyMetricsRepository } from '../modules/body-metrics/body-metrics.repository.js';
import { FoodLogRepository } from '../modules/food-log/food-log.repository.js';
import { FoodsRepository } from '../modules/foods/foods.repository.js';
import { FriendsRepository } from '../modules/friends/friends.repository.js';
import { NutritionGoalsRepository } from '../modules/nutrition-goals/nutrition-goals.repository.js';
import { NutritionGoalsService } from '../modules/nutrition-goals/nutrition-goals.service.js';
import { WorkoutSessionsRepository } from '../modules/workout-sessions/workout-sessions.repository.js';
import { WorkoutTemplatesRepository } from '../modules/workout-templates/workout-templates.repository.js';
import { PrismaService } from '../prisma/prisma.service.js';

import { generateDemoBodyMetrics } from './demo-body-metrics.js';
import { generateDemoMeals } from './demo-meals.js';
import { generateDemoSessions } from './demo-sessions.js';

// Development only: (re)creates a demo account with months of data, and a friend of it.
// Usage: pnpm --filter api seed:demo
const DEMO = { email: 'demo@example.com', displayName: 'Demo', weeks: 26 };
/** Shares everything but measurements with the demo account. */
const FRIEND = { email: 'friend@example.com', displayName: 'Demo friend', weeks: 14 };
const DEMO_PASSWORD = 'demo account only';
const TIMEZONE = 'Africa/Tunis';
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

const env = parseEnv(process.env);
// The password is public, so this account must never exist on a reachable server.
if (env.NODE_ENV === 'production' || !LOCAL_HOSTS.includes(new URL(env.DATABASE_URL).hostname)) {
  throw new Error('The demo account can only be created in a local development database');
}

const prisma = new PrismaService(new AppConfig(env));
const today = todayInTimezone(TIMEZONE, new Date());

async function recreateAccount({ email, displayName, weeks }: typeof DEMO): Promise<string> {
  await prisma.user.deleteMany({ where: { email } });
  const user = await prisma.user.create({
    data: {
      email,
      displayName,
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
  const sessions = generateDemoSessions(today, weeks);
  const templates = new WorkoutTemplatesRepository(prisma);
  const templateIds = new Map<string, string>();
  const demoTemplateId = async ({ name, exercises }: (typeof sessions)[number]) => {
    const id =
      templateIds.get(name) ??
      (
        await templates.create(
          user.id,
          createWorkoutTemplateSchema.parse({
            name,
            exercises: exercises.map((item) => ({
              exerciseId: idByName.get(item.name),
              targetSets: item.sets.length,
              targetReps: item.sets.at(-1)?.reps,
            })),
          }),
        )
      ).id;
    templateIds.set(name, id);
    return id;
  };
  for (const demo of sessions) {
    const { exercises, ...session } = demo;
    const input = saveWorkoutSessionSchema.parse({
      ...session,
      templateId: await demoTemplateId(demo),
      exercises: exercises.map(({ name, sets }) => ({ exerciseId: idByName.get(name), sets })),
    });
    await repository.create(user.id, input);
  }
  const bodyMetrics = new BodyMetricsRepository(prisma);
  for (const day of generateDemoBodyMetrics(today, weeks)) await bodyMetrics.save(user.id, day);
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
  return user.id;
}

try {
  const demoId = await recreateAccount(DEMO);
  const friendId = await recreateAccount(FRIEND);
  const friends = new FriendsRepository(prisma);
  await friends.request(friendId, demoId);
  await friends.request(demoId, friendId);
  await friends.updateSharing(demoId, { workouts: true });
  await friends.updateSharing(friendId, { workouts: true, bodyWeight: true, nutrition: true });

  process.stdout.write(
    `Accounts created: ${DEMO.email} and ${FRIEND.email}. Password of both: ${DEMO_PASSWORD}\n`,
  );
} finally {
  await prisma.$disconnect();
}
