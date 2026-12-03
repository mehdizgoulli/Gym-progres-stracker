import { E1RM_MAX_REPS, estimateOneRepMax, trainingVolume } from './strength.js';

export type RecordType = 'MAX_WEIGHT_AT_REPS' | 'BEST_E1RM' | 'BEST_SESSION_VOLUME';

/** Working sets (no warm-ups) of one exercise in one session, in the order performed. */
export interface ExerciseSession {
  sessionId: string;
  sets: readonly { id: string; weightKg: number; reps: number }[];
}

export interface RecordEntry {
  sessionId: string;
  /** Null for session volume, which no single set achieved. */
  setId: string | null;
  type: RecordType;
  /** The rep count of a MAX_WEIGHT_AT_REPS record, otherwise null. */
  reps: number | null;
  value: number;
  /** The value that was beaten; null for the first ever value, which is only a baseline. */
  previousValue: number | null;
}

type Candidate = Omit<RecordEntry, 'sessionId' | 'previousValue'>;

/**
 * Every record in the history of one exercise, given its sessions from oldest to newest.
 * Recomputing it all, instead of comparing with stored bests, keeps it right after any edit.
 */
export function computeRecordHistory(sessions: readonly ExerciseSession[]): RecordEntry[] {
  const bests = new Map<string, number>();
  const history: RecordEntry[] = [];

  for (const { sessionId, sets } of sessions) {
    for (const [key, candidate] of sessionBests(sets)) {
      const previousValue = bests.get(key) ?? null;
      if (previousValue !== null && candidate.value <= previousValue) continue;
      bests.set(key, candidate.value);
      history.push({ ...candidate, sessionId, previousValue });
    }
  }
  return history;
}

/** At most one candidate per kind of record, so 80 kg then 85 kg in one session is one record. */
function sessionBests(sets: ExerciseSession['sets']): Map<string, Candidate> {
  const bests = new Map<string, Candidate>();
  const consider = (key: string, candidate: Candidate) => {
    const best = bests.get(key);
    if (candidate.value > 0 && (!best || candidate.value > best.value)) bests.set(key, candidate);
  };

  for (const { id, weightKg, reps } of sets) {
    if (reps <= E1RM_MAX_REPS) {
      consider(`MAX_WEIGHT_AT_REPS:${reps}`, {
        type: 'MAX_WEIGHT_AT_REPS',
        setId: id,
        reps,
        value: weightKg,
      });
    }
    const e1rm = estimateOneRepMax(weightKg, reps);
    if (e1rm !== null) {
      consider('BEST_E1RM', { type: 'BEST_E1RM', setId: id, reps: null, value: e1rm });
    }
  }
  const volume = trainingVolume(sets.map((set) => ({ ...set, isWarmup: false })));
  consider('BEST_SESSION_VOLUME', {
    type: 'BEST_SESSION_VOLUME',
    setId: null,
    reps: null,
    value: volume,
  });
  return bests;
}
