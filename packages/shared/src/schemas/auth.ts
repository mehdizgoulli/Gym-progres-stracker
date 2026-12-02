import { z } from 'zod';

import { existingPasswordSchema, newPasswordSchema } from './password.js';
import { displayNameSchema, emailSchema, timezoneSchema, userProfileSchema } from './user.js';

const INVITE_CODE_MAX_LENGTH = 64;

export const registerSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(1, { error: 'Enter your invite code' })
    .max(INVITE_CODE_MAX_LENGTH, { error: 'This invite code is too long' }),
  email: emailSchema,
  displayName: displayNameSchema,
  password: newPasswordSchema,
  timezone: timezoneSchema.default('UTC'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: existingPasswordSchema,
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z.object({
  currentPassword: existingPasswordSchema,
  newPassword: newPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** The refresh token is never in a body: it only travels in an httpOnly cookie. */
export const authSessionSchema = z.object({
  accessToken: z.string().min(1),
  expiresInSeconds: z.number().int().positive(),
  user: userProfileSchema,
});
export type AuthSession = z.infer<typeof authSessionSchema>;
