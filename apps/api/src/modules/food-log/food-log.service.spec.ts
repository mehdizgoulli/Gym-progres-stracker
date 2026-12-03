import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NotFoundError, ValidationError } from '../../common/errors/domain-errors.js';
import type { FoodsService } from '../foods/foods.service.js';
import type { MealTemplatesRepository } from '../meal-templates/meal-templates.repository.js';
import { MealTemplatesService } from '../meal-templates/meal-templates.service.js';
import type { UsersService } from '../users/users.service.js';

import type { FoodLogRepository } from './food-log.repository.js';
import { FoodLogService } from './food-log.service.js';

const meal = { date: '2026-12-03', mealType: 'LUNCH' as const };
const items = [{ foodId: 'f', grams: 150 }];
const food = { id: 'f', per100g: { kcal: 100, proteinG: 10, carbsG: null, fatG: 2 } };

describe('FoodLogService and MealTemplatesService', () => {
  const log = { findDay: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() };
  const templates = { list: vi.fn(), find: vi.fn(), create: vi.fn(), delete: vi.fn() };
  const assertVisible = vi.fn();
  const assertNotInFuture = vi.fn();
  const foods = { assertVisible } as unknown as FoodsService;
  const service = new FoodLogService(log as unknown as FoodLogRepository, foods, {
    assertNotInFuture,
  } as unknown as UsersService);
  const meals = new MealTemplatesService(
    templates as unknown as MealTemplatesRepository,
    foods,
    service,
  );

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('adds up the portions of a day', async () => {
    log.findDay.mockResolvedValue([
      { grams: 150, food },
      { grams: 50, food },
    ]);
    await expect(service.getDay('u', { date: meal.date })).resolves.toMatchObject({
      totals: { kcal: 200, proteinG: 20, carbsG: 0, fatG: 4, incomplete: ['carbsG'] },
    });
  });

  it('logs nothing for a future date or a food the user cannot see', async () => {
    assertNotInFuture.mockRejectedValueOnce(new ValidationError([]));
    await expect(service.create('u', { ...meal, items })).rejects.toThrow(ValidationError);
    assertVisible.mockRejectedValueOnce(new ValidationError([]));
    await expect(service.create('u', { ...meal, items })).rejects.toThrow(ValidationError);
    expect(assertVisible).toHaveBeenCalledWith('u', ['f']);
    expect(log.create).not.toHaveBeenCalled();
  });

  it('copies a saved meal into the diary', async () => {
    templates.find.mockResolvedValue({ id: 't', items: [{ grams: 150, food }] });
    await meals.apply('u', 't', meal);
    expect(log.create).toHaveBeenCalledWith('u', { ...meal, items });
  });

  it('does not save a meal with foods the user cannot see', async () => {
    assertVisible.mockRejectedValue(new ValidationError([]));
    await expect(meals.create('u', { name: 'Lunch', items })).rejects.toThrow(ValidationError);
    expect(templates.create).not.toHaveBeenCalled();
  });

  it('throws NotFoundError for rows the user does not own', async () => {
    log.update.mockResolvedValue(null);
    log.delete.mockResolvedValue(false);
    templates.find.mockResolvedValue(null);
    templates.delete.mockResolvedValue(false);
    await expect(service.update('u', 'l', { grams: 1 })).rejects.toThrow(NotFoundError);
    await expect(service.delete('u', 'l')).rejects.toThrow(NotFoundError);
    await expect(meals.apply('u', 't', meal)).rejects.toThrow(NotFoundError);
    await expect(meals.delete('u', 't')).rejects.toThrow(NotFoundError);
  });
});
