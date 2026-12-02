import { describe, expect, it, vi } from 'vitest';

import { UnauthorizedError } from '../../common/errors/domain-errors.js';

import type { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

const serviceReturning = (result: unknown) => {
  const repo = {
    findProfile: vi.fn().mockResolvedValue(result),
    updateProfile: vi.fn().mockResolvedValue(result),
  };
  return { repo, service: new UsersService(repo as unknown as UsersRepository) };
};

describe('UsersService', () => {
  it('scopes reads and updates to the given user', async () => {
    const { repo, service } = serviceReturning({ id: 'user-1' });
    await service.getProfile('user-1');
    await service.updateProfile('user-1', { displayName: 'Sam' });
    expect(repo.findProfile).toHaveBeenCalledWith('user-1');
    expect(repo.updateProfile).toHaveBeenCalledWith('user-1', { displayName: 'Sam' });
  });

  it('treats a deleted account as unauthenticated', async () => {
    const { service } = serviceReturning(null);
    await expect(service.getProfile('user-1')).rejects.toThrow(UnauthorizedError);
    await expect(service.updateProfile('user-1', {})).rejects.toThrow(UnauthorizedError);
  });
});
