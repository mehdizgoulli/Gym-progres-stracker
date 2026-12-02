import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dirname, '../../..');
const DEV_COMMAND = 'pnpm --silent --filter api invite:create';

/** Uses the real admin CLI. CI points E2E_INVITE_COMMAND at the API container. */
export function createInviteCode(): string {
  const command = process.env.E2E_INVITE_COMMAND ?? DEV_COMMAND;
  return execSync(command, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}
