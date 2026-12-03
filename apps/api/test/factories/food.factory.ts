import { foodSchema } from '@gym/shared';
import type { Food } from '@gym/shared';

import type { UserApi } from '../support/http.js';

let sequence = 0;

export function foodBody(name?: string, per100g: object = {}) {
  sequence += 1;
  return {
    name: name ?? `Food ${sequence}`,
    brand: null,
    per100g: { kcal: 100, proteinG: 10, carbsG: 5, fatG: 2, ...per100g },
  };
}

export async function createFood(api: UserApi, name?: string, per100g: object = {}): Promise<Food> {
  const res = await api.post('/foods').send(foodBody(name, per100g)).expect(201);
  return foodSchema.parse(res.body);
}
