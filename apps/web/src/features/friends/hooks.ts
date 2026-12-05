import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { HOME_QUERY_KEY } from '@/lib/api/query-keys';
import { retryUnlessClientError } from '@/lib/api/retry';

import {
  acceptRequest,
  deleteRequest,
  fetchFriend,
  fetchFriendTargets,
  fetchFriends,
  fetchRanking,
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

/** With an interval, new requests show up while the page stays open. */
export function useFriends(refetchInterval: number | false = false) {
  return useQuery({
    queryKey: friendKeys.overview,
    queryFn: ({ signal }) => fetchFriends(signal),
    refetchInterval,
  });
}

export function useRanking() {
  return useQuery({
    queryKey: [...HOME_QUERY_KEY, 'ranking'],
    queryFn: ({ signal }) => fetchRanking(signal),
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
      toast.success('Sharing updated');
      queryClient.setQueryData(friendKeys.sharing, settings);
    },
  });
}

export function useSendFriendRequest() {
  return useFriendAction(
    sendFriendRequest,
    'Sent. If they had asked you first, you are now friends.',
  );
}

export function useAcceptRequest(displayName: string) {
  return useFriendAction(acceptRequest, `You and ${displayName} are now friends`);
}

export function useDeclineRequest() {
  return useFriendAction(deleteRequest, 'Request declined');
}

/** Any change of a relationship: accept, decline, unfriend, block… */
export function useFriendAction<TVariables>(
  action: (variables: TVariables) => Promise<undefined>,
  successMessage: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    // Not in the component: it is gone once the lists are refreshed.
    onSuccess: () => {
      toast.success(successMessage);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: friendKeys.overview }),
        queryClient.invalidateQueries({ queryKey: HOME_QUERY_KEY }),
      ]);
    },
  });
}
