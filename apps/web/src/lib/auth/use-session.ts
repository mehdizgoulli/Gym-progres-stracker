import { useSyncExternalStore } from 'react';

import { sessionManager } from './session';
import type { SessionState } from './session-manager';

const SERVER_STATE: SessionState = { status: 'loading' };

export function useSession(): SessionState {
  return useSyncExternalStore(
    sessionManager.subscribe,
    sessionManager.getState,
    () => SERVER_STATE,
  );
}
