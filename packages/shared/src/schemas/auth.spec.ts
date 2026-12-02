import { describe, expect, it } from 'vitest';

import { loginSchema, registerSchema } from './auth.js';

const validRegistration = {
  inviteCode: 'abc',
  email: '  Sam@Example.COM ',
  displayName: ' Sam ',
  password: 'correct horse battery',
};

describe('registerSchema', () => {
  it('normalizes email and display name and defaults the timezone', () => {
    expect(registerSchema.parse(validRegistration)).toMatchObject({
      email: 'sam@example.com',
      displayName: 'Sam',
      timezone: 'UTC',
    });
  });

  it.each([
    ['too short', 'short-pass1'],
    ['too long', 'ab'.repeat(65)],
    ['common', 'Password1234'],
    ['a single repeated character', 'aaaaaaaaaaaaaa'],
  ])('rejects a password that is %s', (_reason, password) => {
    expect(registerSchema.safeParse({ ...validRegistration, password }).success).toBe(false);
  });

  it('strips unknown keys', () => {
    expect(registerSchema.parse({ ...validRegistration, id: 'x' })).not.toHaveProperty('id');
  });
});

describe('loginSchema', () => {
  it('does not apply the new-password policy', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'old' }).success).toBe(true);
  });

  it('caps the password length', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x'.repeat(129) }).success).toBe(
      false,
    );
  });
});
