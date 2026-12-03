import { z } from 'zod';

const commaSeparatedUrls = z
  .string()
  .min(1)
  .transform((value) => value.split(',').map((origin) => origin.trim()))
  .pipe(z.array(z.url()).min(1));

const JWT_SECRET_MIN_LENGTH = 32;

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.url().refine((url) => /^postgres(ql)?:\/\//.test(url), {
    error: 'must be a postgres:// or postgresql:// connection string',
  }),
  CORS_ORIGINS: commaSeparatedUrls,
  JWT_ACCESS_SECRET: z.string().min(JWT_SECRET_MIN_LENGTH),
  /** Open Food Facts asks every app to identify itself: "Name/Version (contact)". */
  OFF_USER_AGENT: z
    .string()
    .regex(/^[\x20-\x7e]{1,200}$/)
    .default('PrivateFoodDiary/1.0'),
  THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),
});

export type Env = z.infer<typeof envSchema>;

export class InvalidEnvError extends Error {
  constructor(issues: readonly string[]) {
    super(`Invalid environment configuration:\n${issues.join('\n')}`);
    this.name = 'InvalidEnvError';
  }
}

/**
 * Validates the environment. Error messages name the variable and the rule, never the value,
 * so secrets cannot leak into boot logs.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new InvalidEnvError(
      result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`),
    );
  }
  return result.data;
}
