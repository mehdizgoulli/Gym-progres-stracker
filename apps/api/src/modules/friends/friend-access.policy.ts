import type { Friend, SharingCategory } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { NotFoundError } from '../../common/errors/domain-errors.js';

import { FriendsRepository } from './friends.repository.js';

/**
 * The only way to another user's data. It asks the database every time, so unsharing, unfriending and
 * blocking work from the next request on. Every refusal is the same 404: it does not reveal whether the
 * user exists, is a friend, or has data.
 */
@Injectable()
export class FriendAccessPolicy {
  constructor(private readonly friends: FriendsRepository) {}

  async assertFriend(viewerId: string, ownerId: string): Promise<Friend> {
    const friend = await this.friends.findFriend(viewerId, ownerId);
    if (!friend) throw new NotFoundError('Friend');
    return friend;
  }

  /** For views about several friends at once: only those who share the category. */
  listFriendsSharing(viewerId: string, category: SharingCategory): Promise<Friend[]> {
    return this.friends.listFriendsSharing(viewerId, category);
  }

  async assertCanView(viewerId: string, ownerId: string, category: SharingCategory): Promise<void> {
    const friend = await this.assertFriend(viewerId, ownerId);
    if (!friend.sharing[category]) throw new NotFoundError('Friend');
  }
}
