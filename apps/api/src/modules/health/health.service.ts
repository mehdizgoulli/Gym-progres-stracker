import type { HealthResponse } from '@gym/shared';
import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async readiness(): Promise<HealthResponse> {
    const database = await this.checkDatabase();
    return { status: database, checks: { database } };
  }

  private async checkDatabase(): Promise<'ok' | 'error'> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'ok';
    } catch (error) {
      this.logger.warn({ err: error }, 'Database readiness check failed');
      return 'error';
    }
  }
}
