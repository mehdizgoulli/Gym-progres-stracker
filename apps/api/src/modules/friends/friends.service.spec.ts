import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/domain-errors.js';
import type { UsersService } from '../users/users.service.js';
import type { WorkoutSessionsService } from '../workout-sessions/workout-sessions.service.js';

import { FriendAccessPolicy } from './friend-access.policy.js';
import { NOTHING_SHARED } from './friends.repository.js';
import type { FriendsRepository } from './friends.repository.js';
import { FriendsService } from './friends.service.js';

describe('friends', () => {
  const repo = {
    findUserIdByEmail: vi.fn(),
    getOverview: vi.fn(),
    request: vi.fn(),
    accept: vi.fn(),
    deleteRequest: vi.fn(),
    unfriend: vi.fn(),
    block: vi.fn(),
    unblock: vi.fn(),
    findFriend: vi.fn(),
    listFriendsSharing: vi.fn(),
    getSharing: vi.fn(),
    updateSharing: vi.fn(),
  };
  const policy = new FriendAccessPolicy(repo as unknown as FriendsRepository);
  const countByUser = vi.fn();
  const service = new FriendsService(
    repo as unknown as FriendsRepository,
    policy,
    {
      getProfile: () => Promise.resolve({ displayName: 'Me', timezone: 'UTC' }),
    } as unknown as UsersService,
    { countByUser } as unknown as WorkoutSessionsService,
  );
  const email = 'sam@example.com';

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('ranks by workouts, then by name, and only counts people whose workouts are shared', async () => {
    repo.listFriendsSharing.mockResolvedValue([
      { userId: 'z', displayName: 'Zoe' },
      { userId: 'a', displayName: 'Ali' },
    ]);
    countByUser.mockResolvedValue(new Map([['a', 3]]));
    const { entries } = await service.getRanking('me');
    expect(entries.map((entry) => [entry.displayName, entry.workoutCount, entry.isMe])).toEqual([
      ['Ali', 3, false],
      ['Me', 0, true],
      ['Zoe', 0, false],
    ]);
    expect(repo.listFriendsSharing).toHaveBeenCalledWith('me', 'workouts');
    expect(countByUser.mock.calls[0]?.[0]).toEqual(['me', 'z', 'a']);
  });

  describe('FriendAccessPolicy', () => {
    it('needs a friendship', async () => {
      repo.findFriend.mockResolvedValue(null);
      await expect(policy.assertCanView('v', 'o', 'workouts')).rejects.toThrow(NotFoundError);
      await expect(policy.assertFriend('v', 'o')).rejects.toThrow(NotFoundError);
    });

    it('needs the very category, and asks again every time', async () => {
      repo.findFriend.mockResolvedValue({ sharing: { ...NOTHING_SHARED, workouts: true } });
      await expect(policy.assertCanView('v', 'o', 'workouts')).resolves.toBeUndefined();
      await expect(policy.assertCanView('v', 'o', 'bodyWeight')).rejects.toThrow(NotFoundError);
      repo.findFriend.mockResolvedValue({ sharing: NOTHING_SHARED });
      await expect(policy.assertCanView('v', 'o', 'workouts')).rejects.toThrow(NotFoundError);
      expect(repo.findFriend).toHaveBeenCalledTimes(3);
      expect(repo.findFriend).toHaveBeenCalledWith('v', 'o');
    });
  });

  describe('requests', () => {
    it('cannot go to oneself', async () => {
      repo.findUserIdByEmail.mockResolvedValue('u');
      await expect(service.sendRequest('u', { email })).rejects.toThrow(ValidationError);
      expect(repo.request).not.toHaveBeenCalled();
    });

    it('treat an unknown person and one who blocked us alike', async () => {
      const failure = async () => service.sendRequest('u', { email }).catch((e: unknown) => e);
      repo.findUserIdByEmail.mockResolvedValue(null);
      const unknown = await failure();
      repo.findUserIdByEmail.mockResolvedValue('o');
      repo.request.mockResolvedValue('not_found');
      expect(await failure()).toEqual(unknown);
      expect(unknown).toBeInstanceOf(ValidationError);
    });

    it.each(['sent', 'accepted'])('succeed when %s', async (result) => {
      repo.findUserIdByEmail.mockResolvedValue('o');
      repo.request.mockResolvedValue(result);
      await expect(service.sendRequest('u', { email })).resolves.toBeUndefined();
    });

    it.each(['already_friends', 'blocked_by_me'])('conflict when %s', async (result) => {
      repo.findUserIdByEmail.mockResolvedValue('o');
      repo.request.mockResolvedValue(result);
      await expect(service.sendRequest('u', { email })).rejects.toThrow(ConflictError);
    });
  });

  it('reports every change to something that is not ours as missing', async () => {
    for (const method of ['accept', 'deleteRequest', 'unfriend', 'block', 'unblock'] as const) {
      repo[method].mockResolvedValue(false);
    }
    await expect(service.acceptRequest('u', 'r')).rejects.toThrow(NotFoundError);
    await expect(service.deleteRequest('u', 'r')).rejects.toThrow(NotFoundError);
    await expect(service.unfriend('u', 'o')).rejects.toThrow(NotFoundError);
    await expect(service.block('u', 'o')).rejects.toThrow(NotFoundError);
    await expect(service.unblock('u', 'o')).rejects.toThrow(NotFoundError);
  });

  it("only reads and changes one's own settings", async () => {
    await service.getOverview('u');
    await service.getSharing('u');
    await service.updateSharing('u', { workouts: true });
    expect(repo.getOverview).toHaveBeenCalledWith('u');
    expect(repo.getSharing).toHaveBeenCalledWith('u');
    expect(repo.updateSharing).toHaveBeenCalledWith('u', { workouts: true });
  });
});
