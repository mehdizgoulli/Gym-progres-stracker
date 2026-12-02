import type { RegisterInput } from '@gym/shared';
import { Injectable } from '@nestjs/common';

import type { AuthEventType } from '../../generated/prisma/client.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface NewRefreshToken {
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
}

export interface NewAuthEvent {
  type: AuthEventType;
  userId?: string;
  emailHash?: string;
  ip: string;
  userAgent: string | null;
}

export type RegistrationResult =
  { status: 'created'; userId: string } | { status: 'invalid_invite' } | { status: 'email_taken' };

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isInviteUsable(codeHash: string, now: Date): Promise<boolean> {
    const count = await this.prisma.inviteCode.count({
      where: { codeHash, usedAt: null, expiresAt: { gt: now } },
    });
    return count > 0;
  }

  /** Claims the invite and creates the account atomically; a failed signup keeps the invite. */
  async register(
    input: Omit<RegisterInput, 'password' | 'inviteCode'>,
    passwordHash: string,
    codeHash: string,
    now: Date,
  ): Promise<RegistrationResult> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // The conditional update takes a row lock, so concurrent signups cannot share a code.
        const claimed = await tx.inviteCode.updateMany({
          where: { codeHash, usedAt: null, expiresAt: { gt: now } },
          data: { usedAt: now },
        });
        if (claimed.count === 0) return { status: 'invalid_invite' };

        const { id } = await tx.user.create({
          data: {
            email: input.email,
            displayName: input.displayName,
            timezone: input.timezone,
            passwordHash,
          },
          select: { id: true },
        });
        await tx.inviteCode.update({ where: { codeHash }, data: { usedById: id } });
        return { status: 'created', userId: id };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { status: 'email_taken' };
      }
      throw error;
    }
  }

  findCredentialsByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });
  }

  findCredentialsById(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
  }

  /** Failures since the last successful login, within the window. */
  async findRecentLoginFailures(emailHash: string, since: Date) {
    const lastSuccess = await this.prisma.authEvent.findFirst({
      where: { emailHash, type: 'LOGIN_SUCCEEDED', createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const failures = await this.prisma.authEvent.aggregate({
      where: {
        emailHash,
        type: 'LOGIN_FAILED',
        createdAt: lastSuccess ? { gt: lastSuccess.createdAt } : { gte: since },
      },
      _count: true,
      _max: { createdAt: true },
    });
    return { count: failures._count, lastFailureAt: failures._max.createdAt };
  }

  async createRefreshToken(userId: string, token: NewRefreshToken, now: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.refreshToken.deleteMany({ where: { userId, expiresAt: { lt: now } } }),
      this.prisma.refreshToken.create({ data: { userId, ...token } }),
    ]);
  }

  findRefreshToken(tokenHash: string) {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, familyId: true, expiresAt: true, revokedAt: true },
    });
  }

  /** Returns false if another request already used the token. */
  rotateRefreshToken(
    current: { id: string; userId: string },
    next: NewRefreshToken,
    now: Date,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { id: current.id, revokedAt: null },
        data: { revokedAt: now },
      });
      if (revoked.count === 0) return false;
      await tx.refreshToken.create({ data: { userId: current.userId, ...next } });
      return true;
    });
  }

  /** Returns how many tokens were still active. */
  async revokeFamily(familyId: string, now: Date): Promise<number> {
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: now },
    });
    return count;
  }

  async revokeAllForUser(userId: string, now: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  async changePassword(userId: string, passwordHash: string, now: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }

  async recordEvent(event: NewAuthEvent): Promise<void> {
    await this.prisma.authEvent.create({ data: event });
  }
}
