import { useMutation, useQueryClient } from '@tanstack/react-query';

import { NUTRITION_QUERY_KEY } from '@/lib/api/query-keys';
import { sessionManager } from '@/lib/auth/session';

import { updateProfile } from './api';

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (profile) => {
      sessionManager.updateUser(profile);
      return queryClient.invalidateQueries({ queryKey: NUTRITION_QUERY_KEY });
    },
  });
}
