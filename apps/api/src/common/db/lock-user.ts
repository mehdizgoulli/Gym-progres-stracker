import type { Prisma } from '../../generated/prisma/client.js';

/**
 * Serializes changes to a user's derived data (records, nutrition goals) until the transaction ends.
 * Otherwise two simultaneous changes could each compute a result without seeing the other.
 */
export async function lockUser(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
}
