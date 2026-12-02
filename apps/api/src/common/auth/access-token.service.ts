import { Injectable } from '@nestjs/common';
import { SignJWT, jwtVerify } from 'jose';
import { v7 as uuidv7, validate as isUuid } from 'uuid';

import { AppConfig } from '../../config/app-config.js';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const ALGORITHM = 'HS256';
const ISSUER = 'gym-tracker-api';
const AUDIENCE = 'gym-tracker-web';

@Injectable()
export class AccessTokenService {
  private readonly key: Uint8Array;

  constructor(config: AppConfig) {
    this.key = new TextEncoder().encode(config.get('JWT_ACCESS_SECRET'));
  }

  sign(userId: string): Promise<string> {
    const issuedAt = Math.floor(Date.now() / 1000);
    return new SignJWT()
      .setProtectedHeader({ alg: ALGORITHM })
      .setSubject(userId)
      .setJti(uuidv7())
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + ACCESS_TOKEN_TTL_SECONDS)
      .sign(this.key);
  }

  /** Returns the user id, or null for any invalid, expired or foreign token. */
  async verify(token: string): Promise<string | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: [ALGORITHM],
        issuer: ISSUER,
        audience: AUDIENCE,
        requiredClaims: ['sub', 'exp', 'jti'],
      });
      return isUuid(payload.sub) ? (payload.sub ?? null) : null;
    } catch {
      return null;
    }
  }
}
