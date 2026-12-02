import { execFileSync } from 'node:child_process';
import type { ExecFileSyncOptionsWithStringEncoding } from 'node:child_process';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dirname, '../../..');

/** Uses the real admin CLI: in the API container when E2E_STACK=docker, else in the workspace. */
export function createInviteCode(): string {
  const options: ExecFileSyncOptionsWithStringEncoding = {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  };

  const output =
    process.env.E2E_STACK === 'docker'
      ? execFileSync(
          'docker',
          [
            'compose',
            '--file=infra/docker/docker-compose.yml',
            'exec',
            '-T',
            'api',
            'node',
            'dist/cli/create-invite.js',
          ],
          options,
        )
      : execFileSync('pnpm', ['--silent', '--filter', 'api', 'invite:create'], options);
  return output.trim();
}
