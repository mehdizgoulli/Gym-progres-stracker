import type {
  Friend,
  FriendsOverview,
  SendFriendRequestInput,
  SharingSettings,
  UpdateSharingSettingsInput,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/domain-errors.js';

import { FriendAccessPolicy } from './friend-access.policy.js';
import { FriendsRepository } from './friends.repository.js';

@Injectable()
export class FriendsService {
  constructor(
    private readonly friends: FriendsRepository,
    private readonly access: FriendAccessPolicy,
  ) {}

  getOverview(userId: string): Promise<FriendsOverview> {
    return this.friends.getOverview(userId);
  }

  getFriend(userId: string, friendId: string): Promise<Friend> {
    return this.access.assertFriend(userId, friendId);
  }

  async sendRequest(userId: string, { email }: SendFriendRequestInput): Promise<void> {
    const otherId = await this.friends.findUserIdByEmail(email);
    if (otherId === userId) throw invalidEmail('This is your own email address');
    const result = otherId === null ? 'not_found' : await this.friends.request(userId, otherId);
    // Someone who blocked us looks exactly like someone who does not exist.
    if (result === 'not_found') throw invalidEmail('Nobody here uses this email address');
    if (result === 'already_friends') throw new ConflictError('You are already friends');
    if (result === 'blocked_by_me') {
      throw new ConflictError('You blocked this person. Unblock them first.');
    }
  }

  async acceptRequest(userId: string, id: string): Promise<void> {
    if (!(await this.friends.accept(userId, id))) throw new NotFoundError('FriendRequest');
  }

  async deleteRequest(userId: string, id: string): Promise<void> {
    if (!(await this.friends.deleteRequest(userId, id))) throw new NotFoundError('FriendRequest');
  }

  async unfriend(userId: string, friendId: string): Promise<void> {
    if (!(await this.friends.unfriend(userId, friendId))) throw new NotFoundError('Friend');
  }

  async block(userId: string, otherId: string): Promise<void> {
    if (!(await this.friends.block(userId, otherId))) throw new NotFoundError('Friend');
  }

  async unblock(userId: string, otherId: string): Promise<void> {
    if (!(await this.friends.unblock(userId, otherId))) throw new NotFoundError('Friend');
  }

  getSharing(userId: string): Promise<SharingSettings> {
    return this.friends.getSharing(userId);
  }

  updateSharing(userId: string, input: UpdateSharingSettingsInput): Promise<SharingSettings> {
    return this.friends.updateSharing(userId, input);
  }
}

function invalidEmail(message: string): ValidationError {
  return new ValidationError([{ path: 'email', message }]);
}
