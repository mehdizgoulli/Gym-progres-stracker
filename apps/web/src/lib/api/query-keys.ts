/** Root of all dashboard queries; here because saving a workout makes them stale. */
export const PROGRESS_QUERY_KEY = ['progress'] as const;

/** Root of all nutrition queries; here because body weight and the profile change the targets. */
export const NUTRITION_QUERY_KEY = ['nutrition'] as const;
