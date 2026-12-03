import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { retryUnlessClientError } from '@/lib/api/retry';

import {
  fetchFriend,
  fetchFriendTargets,
  fetchFriends,
  fetchSharing,
  sendFriendRequest,
  updateSharing,
} from './api';

const friendKeys = {
  all: ['friends'] as const,
  overview: ['friends', 'overview'] as const,
  sharing: ['friends', 'sharing'] as const,
  friend: (friendId: string) => ['friends', 'friend', friendId] as const,
  targets: (friendId: string, date: string) => ['friends', 'targets', friendId, date] as const,
};

export function useFriends() {
  return useQuery({
    queryKey: friendKeys.overview,
    queryFn: ({ signal }) => fetchFriends(signal),
  });
}

export function useFriend(friendId: string) {
  return useQuery({
    queryKey: friendKeys.friend(friendId),
    queryFn: ({ signal }) => fetchFriend(friendId, signal),
    retry: retryUnlessClientError,
    // What is shared can change at any time.
    staleTime: 0,
  });
}

export function useFriendTargets(friendId: string, date: string) {
  return useQuery({
    queryKey: friendKeys.targets(friendId, date),
    queryFn: ({ signal }) => fetchFriendTargets(friendId, date, signal),
  });
}

export function useSharing() {
  return useQuery({
    queryKey: friendKeys.sharing,
    queryFn: ({ signal }) => fetchSharing(signal),
  });
}

export function useUpdateSharing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSharing,
    onSuccess: (settings) => {
      queryClient.setQueryData(friendKeys.sharing, settings);
    },
  });
}

export function useSendFriendRequest() {
  return useFriendAction(sendFriendRequest);
}

/** Any change of a relationship: accept, decline, unfriend, block… */
export function useFriendAction<TVariables>(action: (variables: TVariables) => Promise<undefined>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: friendKeys.overview }),
  });
}
