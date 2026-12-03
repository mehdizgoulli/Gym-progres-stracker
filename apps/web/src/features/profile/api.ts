import { userProfileSchema } from '@gym/shared';
import type { UpdateProfileInput, UserProfile } from '@gym/shared';

import { apiClient } from '@/lib/auth/session';

export function updateProfile(input: UpdateProfileInput): Promise<UserProfile> {
  return apiClient.request('/users/me', {
    method: 'PATCH',
    body: input,
    schema: userProfileSchema,
  });
}
