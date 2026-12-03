import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/domain-errors.js';
import type { OpenFoodFactsClient } from '../open-food-facts/open-food-facts.client.js';

import type { FoodsRepository } from './foods.repository.js';
import { FoodsService } from './foods.service.js';

const input = {
  name: 'Oats',
  brand: null,
  per100g: { kcal: 372, proteinG: 13, carbsG: 59, fatG: 7 },
};

describe('FoodsService', () => {
  const repo = {
    list: vi.fn(),
    findRecent: vi.fn(),
    countVisible: vi.fn(),
    findByOffCode: vi.fn(),
    createFromOff: vi.fn(),
    createCustom: vi.fn(),
    updateOwned: vi.fn(),
    deleteOwned: vi.fn(),
  };
  const off = { search: vi.fn(), fetchFood: vi.fn() };
  const service = new FoodsService(
    repo as unknown as FoodsRepository,
    off as unknown as OpenFoodFactsClient,
  );

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('asks Open Food Facts for a product only once', async () => {
    repo.findByOffCode.mockResolvedValue({ id: 'known' });
    await expect(service.importFromOpenFoodFacts({ code: '1' })).resolves.toEqual({ id: 'known' });
    expect(off.fetchFood).not.toHaveBeenCalled();

    repo.findByOffCode.mockResolvedValue(null);
    off.fetchFood.mockResolvedValue(input);
    repo.createFromOff.mockResolvedValue({ id: 'new' });
    await expect(service.importFromOpenFoodFacts({ code: '2' })).resolves.toEqual({ id: 'new' });
    expect(repo.createFromOff).toHaveBeenCalledWith('2', input);
  });

  it('explains when a product has no usable values', async () => {
    repo.findByOffCode.mockResolvedValue(null);
    off.fetchFood.mockResolvedValue(null);
    await expect(service.importFromOpenFoodFacts({ code: '1' })).rejects.toThrow(ValidationError);
    expect(repo.createFromOff).not.toHaveBeenCalled();
  });

  it('counts a food once, however often it is used', async () => {
    repo.countVisible.mockResolvedValue(1);
    await expect(service.assertVisible('u', ['a', 'a'])).resolves.toBeUndefined();
    await expect(service.assertVisible('u', ['a', 'b'])).rejects.toThrow(ValidationError);
  });

  it('scopes everything that is personal to the user', async () => {
    repo.list.mockResolvedValue([]);
    await service.list('u', { limit: 5 });
    await service.getRecent('u');
    await service.create('u', input);
    expect(repo.list).toHaveBeenCalledWith('u', { limit: 5 });
    expect(repo.findRecent).toHaveBeenCalledWith('u');
    expect(repo.createCustom).toHaveBeenCalledWith('u', input);
  });

  it('maps missing and used foods to errors', async () => {
    repo.updateOwned.mockResolvedValue(null);
    await expect(service.update('u', 'f', input)).rejects.toThrow(NotFoundError);
    repo.deleteOwned.mockResolvedValueOnce('not_found').mockResolvedValueOnce('in_use');
    await expect(service.delete('u', 'f')).rejects.toThrow(NotFoundError);
    await expect(service.delete('u', 'f')).rejects.toThrow(ConflictError);
  });
});
