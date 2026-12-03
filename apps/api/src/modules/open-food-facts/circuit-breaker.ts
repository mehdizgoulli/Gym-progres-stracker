/** Stops calling a service that keeps failing, so users get an answer at once instead of waiting. */
export class CircuitBreaker {
  private failures = 0;
  private openUntil = 0;

  constructor(
    private readonly maxFailures: number,
    private readonly cooldownMs: number,
  ) {}

  isOpen(): boolean {
    return Date.now() < this.openUntil;
  }

  recordSuccess(): void {
    this.failures = 0;
  }

  recordFailure(): void {
    this.failures += 1;
    // After a cooldown the count is still high, so a single failed trial opens it again.
    if (this.failures >= this.maxFailures) this.trip();
  }

  trip(): void {
    this.openUntil = Date.now() + this.cooldownMs;
  }
}
