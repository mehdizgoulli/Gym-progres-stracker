import {
  foodLogDaySchema,
  foodLogEntrySchema,
  foodSchema,
  mealTemplateSchema,
  offProductSchema,
  pageSchema,
  recentFoodSchema,
} from '@gym/shared';
import type {
  ApplyMealTemplateInput,
  CreateFoodLogInput,
  CreateMealTemplateInput,
  Food,
  FoodInput,
  FoodLogDay,
  FoodLogEntry,
  MealTemplate,
  OffProduct,
  Page,
  RecentFood,
} from '@gym/shared';
import { z } from 'zod';

import { ownerPath } from '@/lib/api/owner-path';
import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

const foodPageSchema = pageSchema(foodSchema);
const recentFoodsSchema = z.array(recentFoodSchema);
const offProductsSchema = z.array(offProductSchema);
const entryListSchema = z.array(foodLogEntrySchema);
const mealPageSchema = pageSchema(mealTemplateSchema);

const path = (base: string, id: string) => `${base}/${encodeURIComponent(id)}`;

export function fetchDay(
  date: string,
  friendId: string | undefined,
  signal: AbortSignal,
): Promise<FoodLogDay> {
  return apiClient.request(ownerPath(`/food-log${toQueryString({ date })}`, friendId), {
    schema: foodLogDaySchema,
    signal,
  });
}

export function addEntries(input: CreateFoodLogInput): Promise<FoodLogEntry[]> {
  return apiClient.request('/food-log', { method: 'POST', body: input, schema: entryListSchema });
}

export function updateEntry({ id, grams }: { id: string; grams: number }): Promise<FoodLogEntry> {
  return apiClient.request(path('/food-log', id), {
    method: 'PATCH',
    body: { grams },
    schema: foodLogEntrySchema,
  });
}

export function deleteEntry(id: string): Promise<undefined> {
  return apiClient.request(path('/food-log', id), { method: 'DELETE', schema: z.undefined() });
}

export function searchFoods(search: string, signal: AbortSignal): Promise<Page<Food>> {
  return apiClient.request(`/foods${toQueryString({ search })}`, {
    schema: foodPageSchema,
    signal,
  });
}

export function fetchRecentFoods(signal: AbortSignal): Promise<RecentFood[]> {
  return apiClient.request('/foods/recent', { schema: recentFoodsSchema, signal });
}

export function searchOpenFoodFacts(search: string, signal: AbortSignal): Promise<OffProduct[]> {
  return apiClient.request(`/foods/open-food-facts${toQueryString({ search })}`, {
    schema: offProductsSchema,
    signal,
  });
}

export function importFood(code: string): Promise<Food> {
  return apiClient.request('/foods/import', { method: 'POST', body: { code }, schema: foodSchema });
}

/** Creates a food, or corrects it when an id is given. */
export function saveFood(id: string | undefined, input: FoodInput): Promise<Food> {
  return apiClient.request(id === undefined ? '/foods' : path('/foods', id), {
    method: id === undefined ? 'POST' : 'PUT',
    body: input,
    schema: foodSchema,
  });
}

export function fetchMeals(
  cursor: string | undefined,
  signal: AbortSignal,
): Promise<Page<MealTemplate>> {
  return apiClient.request(`/meal-templates${toQueryString({ cursor })}`, {
    schema: mealPageSchema,
    signal,
  });
}

export function saveMeal(input: CreateMealTemplateInput): Promise<MealTemplate> {
  return apiClient.request('/meal-templates', {
    method: 'POST',
    body: input,
    schema: mealTemplateSchema,
  });
}

export function applyMeal({
  id,
  ...input
}: ApplyMealTemplateInput & { id: string }): Promise<FoodLogEntry[]> {
  return apiClient.request(`${path('/meal-templates', id)}/apply`, {
    method: 'POST',
    body: input,
    schema: entryListSchema,
  });
}

export function deleteMeal(id: string): Promise<undefined> {
  return apiClient.request(path('/meal-templates', id), {
    method: 'DELETE',
    schema: z.undefined(),
  });
}
