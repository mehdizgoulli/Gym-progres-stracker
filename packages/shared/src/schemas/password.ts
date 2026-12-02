import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/** Widely leaked passwords that satisfy the length rule; shorter ones are rejected by length. */
const COMMON_PASSWORDS: ReadonlySet<string> = new Set([
  '123456789012',
  '1234567890123',
  '12345678901234',
  '123456789123',
  '123123123123',
  '012345678910',
  'password1234',
  'password12345',
  'password123456',
  'passwordpassword',
  'mypassword123',
  'qwertyuiop12',
  'qwertyuiop123',
  'qwertyuiop[]',
  'qwerty123456',
  'qwerty1234567',
  'qwertyqwerty',
  '1q2w3e4r5t6y',
  '1qaz2wsx3edc',
  'abcdefghijkl',
  'abcdefghijklmnop',
  'abc123abc123',
  'iloveyou1234',
  'iloveyouforever',
  'letmeinletmein',
  'welcome12345',
  'welcome123456',
  'administrator',
  'admin1234567',
  'changeme1234',
  'unbelievable',
  'motdepasse123',
  'motdepasse1234',
  'azertyuiop12',
  'azertyuiop123',
  'azerty123456',
]);

const SINGLE_REPEATED_CHARACTER = /^(.)\1*$/su;

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters` })
  .max(PASSWORD_MAX_LENGTH, { error: `Use at most ${PASSWORD_MAX_LENGTH} characters` })
  .refine(
    (password) =>
      !COMMON_PASSWORDS.has(password.toLowerCase()) && !SINGLE_REPEATED_CHARACTER.test(password),
    { error: 'This password is too common' },
  );

/** For verifying an existing password: only bounded, so policy changes never lock anyone out. */
export const existingPasswordSchema = z
  .string()
  .min(1, { error: 'Enter your password' })
  .max(PASSWORD_MAX_LENGTH, { error: `Use at most ${PASSWORD_MAX_LENGTH} characters` });
