/**
 * In-process circuit breaker for overloaded models.
 *
 * An overloaded Gemini model can take ~25s just to return a 503. After a
 * capacity error, the model is moved to the back of the queue for a short
 * cool-down, so the next requests go straight to a healthy fallback instead of
 * waiting on the same failure. Per server process only; no persistence.
 */
const unavailableUntil = new Map<string, number>();

export const DEFAULT_COOLDOWN_MS = 120_000;

export function markUnavailable(model: string, cooldownMs = DEFAULT_COOLDOWN_MS, now = Date.now()): void {
  unavailableUntil.set(model, now + cooldownMs);
}

export function markAvailable(model: string): void {
  unavailableUntil.delete(model);
}

export function isCoolingDown(model: string, now = Date.now()): boolean {
  const until = unavailableUntil.get(model);
  if (until === undefined) return false;
  if (until <= now) {
    unavailableUntil.delete(model);
    return false;
  }
  return true;
}

/**
 * Keep the configured preference order, but move cooling-down models to the
 * end (they are still tried as a last resort, never dropped).
 */
export function orderByHealth(models: string[], now = Date.now()): string[] {
  const healthy = models.filter((model) => !isCoolingDown(model, now));
  const cooling = models.filter((model) => isCoolingDown(model, now));
  return [...healthy, ...cooling];
}

/** Test helper. */
export function resetModelHealth(): void {
  unavailableUntil.clear();
}
