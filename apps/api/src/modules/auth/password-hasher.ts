import { randomBytes } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 32 * 1024, // KiB
  timeCost: 3,
  parallelism: 1,
} as const;

@Injectable()
export class PasswordHasher {
  private dummyHash: Promise<string> | undefined;

  hash(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_OPTIONS);
  }

  /**
   * Pass null when the account does not exist: a dummy hash is verified anyway, so response time
   * does not reveal which emails are registered.
   */
  async verify(passwordHash: string | null, password: string): Promise<boolean> {
    if (passwordHash !== null) return argon2.verify(passwordHash, password);
    this.dummyHash ??= this.hash(randomBytes(16).toString('hex'));
    await argon2.verify(await this.dummyHash, password);
    return false;
  }
}
