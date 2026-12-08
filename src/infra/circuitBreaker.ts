export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerOptions {
  name: string;
  failureThreshold?: number;
  errorRateThreshold?: number;
  minSamplesForRate?: number;
  windowSize?: number;
  cooldownMs?: number;
  probeSuccessThreshold?: number;
  nowFn?: () => number;
}

export class CircuitOpenError extends Error {
  readonly circuitName: string;
  constructor(name: string) {
    super(`Circuit breaker "${name}" is OPEN`);
    this.name = 'CircuitOpenError';
    this.circuitName = name;
  }
}

export class CircuitBreaker {
  readonly name: string;
  private readonly failureThreshold: number;
  private readonly errorRateThreshold: number;
  private readonly minSamplesForRate: number;
  private readonly windowSize: number;
  private readonly cooldownMs: number;
  private readonly probeSuccessThreshold: number;
  private readonly nowFn: () => number;

  private state: CircuitState = 'CLOSED';
  private openedAt = 0;
  private consecutiveFailures = 0;
  private probeSuccesses = 0;
  private outcomes: boolean[] = [];

  constructor(options: CircuitBreakerOptions) {
    this.name = options.name;
    this.failureThreshold = options.failureThreshold ?? 4;
    this.errorRateThreshold = options.errorRateThreshold ?? 0.5;
    this.minSamplesForRate = options.minSamplesForRate ?? 8;
    this.windowSize = options.windowSize ?? 10;
    this.cooldownMs = options.cooldownMs ?? 45_000;
    this.probeSuccessThreshold = options.probeSuccessThreshold ?? 2;
    this.nowFn = options.nowFn ?? (() => Date.now());
  }

  getState(now = this.nowFn()): CircuitState {
    if (this.state === 'OPEN' && now - this.openedAt >= this.cooldownMs) {
      this.state = 'HALF_OPEN';
      this.probeSuccesses = 0;
    }
    return this.state;
  }

  canAttempt(now = this.nowFn()): boolean {
    return this.getState(now) !== 'OPEN';
  }

  recordSuccess(): void {
    const current = this.getState();
    this.consecutiveFailures = 0;
    this.pushOutcome(true);

    if (current === 'HALF_OPEN') {
      this.probeSuccesses += 1;
      if (this.probeSuccesses >= this.probeSuccessThreshold) {
        this.reset();
      }
    }
  }

  recordFailure(now = this.nowFn()): void {
    const current = this.getState(now);
    this.consecutiveFailures += 1;
    this.pushOutcome(false);

    if (current === 'HALF_OPEN') {
      this.tripOpen(now);
      return;
    }

    if (this.consecutiveFailures >= this.failureThreshold) {
      this.tripOpen(now);
      return;
    }

    if (this.outcomes.length >= this.minSamplesForRate) {
      const failures = this.outcomes.filter((ok) => !ok).length;
      if (failures / this.outcomes.length >= this.errorRateThreshold) {
        this.tripOpen(now);
      }
    }
  }

  reset(): void {
    this.state = 'CLOSED';
    this.openedAt = 0;
    this.consecutiveFailures = 0;
    this.probeSuccesses = 0;
    this.outcomes = [];
  }

  async execute<T>(
    action: () => Promise<T>,
    onOpenOrFail?: (err: unknown) => Promise<T> | T
  ): Promise<T> {
    if (!this.canAttempt()) {
      if (onOpenOrFail) return onOpenOrFail(new CircuitOpenError(this.name));
      throw new CircuitOpenError(this.name);
    }

    try {
      const value = await action();
      this.recordSuccess();
      return value;
    } catch (err) {
      this.recordFailure();
      if (onOpenOrFail) return onOpenOrFail(err);
      throw err;
    }
  }

  private pushOutcome(ok: boolean): void {
    this.outcomes.push(ok);
    if (this.outcomes.length > this.windowSize) {
      this.outcomes.shift();
    }
  }

  private tripOpen(now: number): void {
    if (this.state !== 'OPEN') {
      console.warn(`[CircuitBreaker] "${this.name}" opened after upstream degradation.`);
    }
    this.state = 'OPEN';
    this.openedAt = now;
    this.probeSuccesses = 0;
  }
}

const registry = new Map<string, CircuitBreaker>();

export function getCircuitBreaker(
  name: string,
  options?: Omit<CircuitBreakerOptions, 'name'>
): CircuitBreaker {
  const existing = registry.get(name);
  if (existing) return existing;
  const created = new CircuitBreaker({ name, ...options });
  registry.set(name, created);
  return created;
}
