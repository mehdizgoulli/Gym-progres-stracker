const WINDOW_MS = 60_000;

/** At most `perMinute` requests in any 60 seconds, for this whole server. */
export class RequestBudget {
  private readonly times: number[] = [];

  constructor(private readonly perMinute: number) {}

  tryTake(): boolean {
    const now = Date.now();
    while (this.times[0] !== undefined && this.times[0] <= now - WINDOW_MS) this.times.shift();
    if (this.times.length >= this.perMinute) return false;
    this.times.push(now);
    return true;
  }
}
