import type { UnitSystem } from '@gym/shared';

import { useSession } from './use-session';

/** The defaults only apply for the instant in which a logged-out page is still on screen. */
export function useUserSettings(): { units: UnitSystem; timezone: string } {
  const session = useSession();
  if (session.status !== 'authenticated') return { units: 'METRIC', timezone: 'UTC' };
  return { units: session.user.unitSystem, timezone: session.user.timezone };
}
