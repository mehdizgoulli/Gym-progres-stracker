import { parseArgs } from 'node:util';

import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';

import { generateOpaqueToken } from '../common/crypto/opaque-token.js';
import { parseEnv } from '../config/env.schema.js';
import { PrismaClient } from '../generated/prisma/client.js';

// Admin-only: whoever can run this already has shell access to the server.
// Usage: pnpm --filter api invite:create [--days 7]
const DAY_MS = 24 * 60 * 60 * 1000;
const optionsSchema = z.object({ days: z.coerce.number().int().min(1).max(90).default(7) });

const { values } = parseArgs({ options: { days: { type: 'string' } } });
const { days } = optionsSchema.parse(values);
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: parseEnv(process.env).DATABASE_URL }),
});

try {
  const { token, hash } = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + days * DAY_MS);
  await prisma.inviteCode.create({ data: { codeHash: hash, expiresAt } });
  // Only the hash is stored, so this is the one time the code is visible.
  process.stdout.write(`${token}\n`);
  process.stderr.write(`Single use, expires ${expiresAt.toISOString()}\n`);
} finally {
  await prisma.$disconnect();
}
