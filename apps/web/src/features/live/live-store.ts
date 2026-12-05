import { useCallback, useSyncExternalStore } from 'react';

import { liveReducer, liveWorkoutSchema } from './live-workout';
import type { LiveAction, LiveWorkout } from './live-workout';

const PREFIX = 'gym-tracker.live-workout.';
const keyOf = (userId: string) => `${PREFIX}${userId}`;

const cache = new Map<string, LiveWorkout | null>();
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};

/** Storage can be missing or full (private windows); then the workout only lives in this tab. */
function read(userId: string): LiveWorkout | null {
  if (!cache.has(userId)) {
    let stored: LiveWorkout | null = null;
    try {
      const text = window.localStorage.getItem(keyOf(userId));
      stored = text === null ? null : liveWorkoutSchema.parse(JSON.parse(text));
    } catch {
      stored = null;
    }
    cache.set(userId, stored);
  }
  return cache.get(userId) ?? null;
}

export function saveLiveWorkout(userId: string, workout: LiveWorkout | null): void {
  cache.set(userId, workout);
  try {
    if (workout === null) window.localStorage.removeItem(keyOf(userId));
    else window.localStorage.setItem(keyOf(userId), JSON.stringify(workout));
  } catch {
    // Kept in memory instead.
  }
  notify();
}

/** On logging out: what was being trained is nobody else's business on a shared computer. */
export function clearLiveWorkouts(): void {
  cache.clear();
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(PREFIX)) window.localStorage.removeItem(key);
    }
  } catch {
    // Nothing stored.
  }
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab changed it.
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(PREFIX)) {
      cache.clear();
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

const onServer = () => null;

export function useLiveWorkout(userId: string | null) {
  const workout = useSyncExternalStore(
    subscribe,
    () => (userId === null ? null : read(userId)),
    onServer,
  );
  const dispatch = useCallback(
    (action: LiveAction) => {
      if (userId === null) return;
      const current = read(userId);
      if (current) saveLiveWorkout(userId, liveReducer(current, action));
    },
    [userId],
  );
  return { workout, dispatch };
}
