import {
  friendNutritionTargetsSchema,
  friendRankingSchema,
  friendSchema,
  friendsOverviewSchema,
  sharingSettingsSchema,
} from '@gym/shared';
import type {
  Friend,
  FriendNutritionTargets,
  FriendRanking,
  FriendsOverview,
  SendFriendRequestInput,
  SharingSettings,
  UpdateSharingSettingsInput,
} from '@gym/shared';
import { z } from 'zod';

import { toQueryString } from '@/lib/api/query-string';
import { apiClient } from '@/lib/auth/session';

const noContent = z.undefined();
const requestPath = (id: string) => `/friends/requests/${encodeURIComponent(id)}`;
const friendPath = (friendId: string) => `/friends/${encodeURIComponent(friendId)}`;

export function fetchFriends(signal: AbortSignal): Promise<FriendsOverview> {
  return apiClient.request('/friends', { schema: friendsOverviewSchema, signal });
}

export function fetchRanking(signal: AbortSignal): Promise<FriendRanking> {
  return apiClient.request('/friends/ranking', { schema: friendRankingSchema, signal });
}

export function fetchFriend(friendId: string, signal: AbortSignal): Promise<Friend> {
  return apiClient.request(friendPath(friendId), { schema: friendSchema, signal });
}

export function fetchFriendTargets(
  friendId: string,
  date: string,
  signal: AbortSignal,
): Promise<FriendNutritionTargets> {
  return apiClient.request(`${friendPath(friendId)}/nutrition-targets${toQueryString({ date })}`, {
    schema: friendNutritionTargetsSchema,
    signal,
  });
}

export function fetchSharing(signal: AbortSignal): Promise<SharingSettings> {
  return apiClient.request('/friends/sharing', { schema: sharingSettingsSchema, signal });
}

export function updateSharing(input: UpdateSharingSettingsInput): Promise<SharingSettings> {
  return apiClient.request('/friends/sharing', {
    method: 'PATCH',
    body: input,
    schema: sharingSettingsSchema,
  });
}

export function sendFriendRequest(input: SendFriendRequestInput): Promise<undefined> {
  return apiClient.request('/friends/requests', { method: 'POST', body: input, schema: noContent });
}

export function acceptRequest(id: string): Promise<undefined> {
  return apiClient.request(`${requestPath(id)}/accept`, { method: 'POST', schema: noContent });
}

/** Declines a request we got, or withdraws one we sent. */
export function deleteRequest(id: string): Promise<undefined> {
  return apiClient.request(requestPath(id), { method: 'DELETE', schema: noContent });
}

export function unfriend(friendId: string): Promise<undefined> {
  return apiClient.request(friendPath(friendId), { method: 'DELETE', schema: noContent });
}

export function block(userId: string): Promise<undefined> {
  return apiClient.request(`${friendPath(userId)}/block`, { method: 'POST', schema: noContent });
}

export function unblock(userId: string): Promise<undefined> {
  return apiClient.request(`${friendPath(userId)}/block`, { method: 'DELETE', schema: noContent });
}
