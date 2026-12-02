import { authSessionSchema } from '@gym/shared';
import type { AuthSession, ChangePasswordInput, LoginInput, RegisterInput } from '@gym/shared';
import { z } from 'zod';

import { apiClient, publicApiClient } from '@/lib/auth/session';

export function login(input: LoginInput): Promise<AuthSession> {
  return publicApiClient.request('/auth/login', {
    method: 'POST',
    body: input,
    schema: authSessionSchema,
  });
}

export function register(input: RegisterInput): Promise<AuthSession> {
  return publicApiClient.request('/auth/register', {
    method: 'POST',
    body: input,
    schema: authSessionSchema,
  });
}

export function changePassword(input: ChangePasswordInput): Promise<AuthSession> {
  return apiClient.request('/auth/change-password', {
    method: 'POST',
    body: input,
    schema: authSessionSchema,
  });
}

export function logoutEverywhere(): Promise<undefined> {
  return apiClient.request('/auth/logout-all', { method: 'POST', schema: z.undefined() });
}
