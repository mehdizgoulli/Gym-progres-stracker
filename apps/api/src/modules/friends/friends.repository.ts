import type {
  Friend,
  FriendsOverview,
  SharingCategory,
  SharingSettings,
  UpdateSharingSettingsInput,
} from '@gym/shared';
import { Injectable } from '@nestjs/common';

import { UNIQUE_VIOLATION, isPrismaError } from '../../common/errors/prisma-errors.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Far above the size of a group of friends; keeps the overview bounded. */
const RELATIONSHIPS_MAX = 500;

export const NOTHING_SHARED: SharingSettings = {
  workouts: false,
  bodyWeight: false,
  measurements: false,
  nutrition: false,
};

const sharingSelect = {
  workouts: true,
  bodyWeight: true,
  measurements: true,
  nutrition: true,
} satisfies Prisma.SharingSettingsSelect;

const otherUserSelect = {
  id: true,
  displayName: true,
  email: true,
  sharingSettings: { select: sharingSelect },
} satisfies Prisma.UserSelect;

type OtherUser = Prisma.UserGetPayload<{ select: typeof otherUserSelect }>;

export type RequestResult = 'sent' | 'accepted' | 'already_friends' | 'blocked_by_me' | 'not_found';

/** The relationship of two users, whoever started it. */
const between = (userId: string, otherId: string): Prisma.FriendshipWhereInput => ({
  OR: [
    { requesterId: userId, addresseeId: otherId },
    { requesterId: otherId, addresseeId: userId },
  ],
});

/** Users with an accepted friendship with this one. */
const isFriendOf = (userId: string): Prisma.UserWhereInput => ({
  OR: [
    { sentFriendships: { some: { addresseeId: userId, status: 'ACCEPTED' } } },
    { receivedFriendships: { some: { requesterId: userId, status: 'ACCEPTED' } } },
  ],
});

@Injectable()
export class FriendsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUserIdByEmail(email: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    return user?.id ?? null;
  }

  async getOverview(userId: string): Promise<FriendsOverview> {
    const rows = await this.prisma.friendship.findMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
      orderBy: { id: 'asc' },
      take: RELATIONSHIPS_MAX,
      select: {
        id: true,
        status: true,
        requesterId: true,
        requester: { select: otherUserSelect },
        addressee: { select: otherUserSelect },
      },
    });

    const overview: FriendsOverview = { friends: [], incoming: [], outgoing: [], blocked: [] };
    for (const { id, status, requesterId, requester, addressee } of rows) {
      const isMine = requesterId === userId;
      const other = isMine ? addressee : requester;
      const { displayName, email } = other;
      if (status === 'ACCEPTED') overview.friends.push(toFriend(other));
      else if (status === 'PENDING' && isMine) overview.outgoing.push({ id, email });
      else if (status === 'PENDING') {
        overview.incoming.push({ id, userId: other.id, displayName, email });
      } else if (isMine) overview.blocked.push({ id, userId: other.id, displayName, email });
      // Someone who blocked us does not appear anywhere.
    }
    overview.friends.sort((a, b) => a.displayName.localeCompare(b.displayName));
    return overview;
  }

  /** If the other person already asked us, asking back accepts. */
  async request(userId: string, otherId: string): Promise<RequestResult> {
    try {
      await this.prisma.friendship.create({
        data: { requesterId: userId, addresseeId: otherId, status: 'PENDING' },
      });
      return 'sent';
    } catch (error) {
      if (!isPrismaError(error, UNIQUE_VIOLATION)) throw error;
    }

    const accepted = await this.prisma.friendship.updateMany({
      where: { requesterId: otherId, addresseeId: userId, status: 'PENDING' },
      data: { status: 'ACCEPTED' },
    });
    if (accepted.count > 0) return 'accepted';

    const existing = await this.prisma.friendship.findFirst({
      where: between(userId, otherId),
      select: { status: true, requesterId: true },
    });
    if (existing?.status === 'ACCEPTED') return 'already_friends';
    if (existing?.status === 'BLOCKED') {
      return existing.requesterId === userId ? 'blocked_by_me' : 'not_found';
    }
    return 'sent';
  }

  async accept(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.friendship.updateMany({
      where: { id, addresseeId: userId, status: 'PENDING' },
      data: { status: 'ACCEPTED' },
    });
    return count > 0;
  }

  /** Declines a request we got, or withdraws one we sent. */
  async deleteRequest(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.friendship.deleteMany({
      where: { id, status: 'PENDING', OR: [{ requesterId: userId }, { addresseeId: userId }] },
    });
    return count > 0;
  }

  async unfriend(userId: string, friendId: string): Promise<boolean> {
    const { count } = await this.prisma.friendship.deleteMany({
      where: { ...between(userId, friendId), status: 'ACCEPTED' },
    });
    return count > 0;
  }

  /** Turns an existing request or friendship into a block by this user. */
  async block(userId: string, otherId: string): Promise<boolean> {
    const { count } = await this.prisma.friendship.updateMany({
      where: { ...between(userId, otherId), status: { in: ['PENDING', 'ACCEPTED'] } },
      data: { requesterId: userId, addresseeId: otherId, status: 'BLOCKED' },
    });
    return count > 0;
  }

  async unblock(userId: string, otherId: string): Promise<boolean> {
    const { count } = await this.prisma.friendship.deleteMany({
      where: { requesterId: userId, addresseeId: otherId, status: 'BLOCKED' },
    });
    return count > 0;
  }

  /** The other user with what they share, or null unless the friendship is accepted. */
  async findFriend(viewerId: string, ownerId: string): Promise<Friend | null> {
    const owner = await this.prisma.user.findFirst({
      where: {
        id: ownerId,
        ...isFriendOf(viewerId),
      },
      select: otherUserSelect,
    });
    return owner && toFriend(owner);
  }

  async listFriendsSharing(viewerId: string, category: SharingCategory): Promise<Friend[]> {
    const owners = await this.prisma.user.findMany({
      where: { ...isFriendOf(viewerId), sharingSettings: { [category]: true } },
      orderBy: { id: 'asc' },
      take: RELATIONSHIPS_MAX,
      select: otherUserSelect,
    });
    return owners.map(toFriend);
  }

  async getSharing(userId: string): Promise<SharingSettings> {
    const settings = await this.prisma.sharingSettings.findUnique({
      where: { userId },
      select: sharingSelect,
    });
    return settings ?? NOTHING_SHARED;
  }

  updateSharing(userId: string, input: UpdateSharingSettingsInput): Promise<SharingSettings> {
    const values = {
      workouts: input.workouts,
      bodyWeight: input.bodyWeight,
      measurements: input.measurements,
      nutrition: input.nutrition,
    };
    return this.prisma.sharingSettings.upsert({
      where: { userId },
      create: { userId, ...values },
      update: values,
      select: sharingSelect,
    });
  }
}

function toFriend({ id, displayName, sharingSettings }: OtherUser): Friend {
  return { userId: id, displayName, sharing: sharingSettings ?? NOTHING_SHARED };
}
