import { execFileSync } from 'node:child_process';

import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

let container: StartedPostgreSqlContainer | undefined;

/** Starts one real PostgreSQL 16 for the whole integration run and applies migrations. */
export async function setup(project: TestProject): Promise<void> {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const databaseUrl = container.getConnectionUri();

  const prisma = (...args: string[]) => {
    execFileSync('pnpm', ['exec', 'prisma', ...args], {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'inherit',
    });
  };
  prisma('migrate', 'deploy');
  // Fails the run if schema.prisma was edited without creating a migration.
  prisma(
    'migrate',
    'diff',
    '--from-config-datasource',
    '--to-schema=prisma/schema.prisma',
    '--exit-code',
  );

  project.provide('databaseUrl', databaseUrl);
}

export async function teardown(): Promise<void> {
  await container?.stop();
}

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
