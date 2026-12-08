import { AgentError } from "./errors";

export interface RetryInfo {
  attempt: number;
  delayMs: number;
  error: AgentError;
}

export interface RetryBudgetOptions {
  /** Total wall-clock time this step may spend, including waits between attempts. */
  budgetMs: number;
  signal?: AbortSignal;
  onRetry?: (info: RetryInfo) => void;
  /** Injectable for tests. */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  now?: () => number;
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/** 3s, 6s, 12s, 15s, 15s … with ±20% jitter so many users don't retry in lock-step. */
export function backoffDelay(attempt: number, random = Math.random): number {
  const base = Math.min(3_000 * 2 ** (attempt - 1), 15_000);
  return Math.round(base * (0.8 + random() * 0.4));
}

/**
 * Re-run a step while it fails with a transient provider error (overload,
 * 5xx, timeout), until the step's time budget is spent. Each attempt already
 * walks the full model fallback chain, so this rides out short demand spikes
 * instead of surfacing them to the user. Non-retryable errors throw at once.
 */
export async function retryWithinBudget<T>(
  fn: () => Promise<T>,
  options: RetryBudgetOptions,
): Promise<T> {
  const sleep = options.sleep ?? defaultSleep;
  const now = options.now ?? Date.now;
  const deadline = now() + options.budgetMs;

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (!(error instanceof AgentError) || !error.retryable || options.signal?.aborted) throw error;
      const delayMs = backoffDelay(attempt);
      if (now() + delayMs >= deadline) throw error;
      options.onRetry?.({ attempt, delayMs, error });
      await sleep(delayMs, options.signal);
    }
  }
}
