import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Request-scoped telemetry context on the server: who the work is for and which
 * generation (trace) it belongs to. Lets deep code (Gemini calls) attribute
 * AI events and errors without threading ids through every function.
 */
export type TelemetryContext = {
  distinctId?: string;
  /** Groups the AI calls of one photoshoot (the generation id). */
  traceId?: string;
  requestId?: string;
};

const storage = new AsyncLocalStorage<TelemetryContext>();

export function runWithTelemetry<T>(context: TelemetryContext, fn: () => T): T {
  return storage.run({ ...storage.getStore(), ...context }, fn);
}

export function telemetryContext(): TelemetryContext {
  return storage.getStore() ?? {};
}
