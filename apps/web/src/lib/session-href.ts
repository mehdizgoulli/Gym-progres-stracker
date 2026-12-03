/** Page of one of our workouts, or of a friend's. */
export function sessionHref(sessionId: string, friendId: string | undefined): string {
  return friendId === undefined
    ? `/workouts/sessions/${sessionId}`
    : `/friends/${friendId}/workouts/${sessionId}`;
}
