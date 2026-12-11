import { AsyncLocalStorage } from "node:async_hooks";

/** An unexpected error logged (logger.error) while a monitored request was running. */
export type NotedError = { component: string; message: string; error: unknown; context: Record<string, unknown> };

/** Per-request monitoring state, set by withApiMonitoring(). */
export type RequestScope = {
  requestId: string;
  route: string;
  method: string;
  startedAt: number;
  errors: NotedError[];
  /** The response has been returned: errors logged later (streams, after()) are reported on their own. */
  finalized: boolean;
};

const requests = new AsyncLocalStorage<RequestScope>();
/** Set while the monitor itself runs, so its own failures can never re-enter it (no recursive alerts). */
const guard = new AsyncLocalStorage<true>();

export function runInScope<T>(scope: RequestScope, fn: () => T): T {
  return requests.run(scope, fn);
}

export function currentScope(): RequestScope | undefined {
  return requests.getStore();
}

export function insideMonitor(): boolean {
  return guard.getStore() === true;
}

export function runGuarded<T>(fn: () => T): T {
  return guard.run(true, fn);
}
