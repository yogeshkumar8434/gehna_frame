import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { RunnableLambda } from "@langchain/core/runnables";
import type { BaseMessage } from "@langchain/core/messages";
import { isCoolingDown, resetModelHealth } from "./model-health";
import { hedgedChain, type ChainEntry } from "./vision-model";

/**
 * A model that answers after `ms` (or hangs until aborted when ms is Infinity).
 * The pending timer stands in for the open HTTP request of a real call.
 */
function model(name: string, ms: number, outcome: "ok" | "503" = "ok") {
  const calls = { started: 0, aborted: 0 };
  const entry: ChainEntry<string> = {
    model: name,
    runnable: RunnableLambda.from<BaseMessage[], string>(
      (_input, config) =>
        new Promise((resolve, reject) => {
          calls.started += 1;
          if (config?.signal?.aborted) return reject(new Error("started with an aborted signal"));
          const timer = setTimeout(
            () => (outcome === "ok" ? resolve(name) : reject(Object.assign(new Error("high demand"), { status: 503 }))),
            Number.isFinite(ms) ? ms : 60_000,
          );
          config?.signal?.addEventListener(
            "abort",
            () => {
              clearTimeout(timer);
              calls.aborted += 1;
              reject(new Error("aborted"));
            },
            { once: true },
          );
        }),
    ),
  };
  return { entry, calls };
}

describe("hedged vision chain", () => {
  beforeEach(() => resetModelHealth());

  it("answers from a fallback when the primary hangs, without waiting for its timeout", async () => {
    const primary = model("primary", Infinity);
    const backup = model("backup", 20);
    const chain = hedgedChain([primary.entry, backup.entry], { timeoutMs: 5_000, hedgeAfterMs: 50 });
    const started = Date.now();
    assert.equal(await chain.invoke([]), "backup");
    assert.ok(Date.now() - started < 1_000, "should not wait for the 5s timeout");
    assert.equal(primary.calls.aborted, 1, "the hung call is cancelled");
  });

  it("uses the primary when it answers before the hedge delay", async () => {
    const primary = model("primary", 10);
    const backup = model("backup", 10);
    const chain = hedgedChain([primary.entry, backup.entry], { timeoutMs: 5_000, hedgeAfterMs: 200 });
    assert.equal(await chain.invoke([]), "primary");
    assert.equal(backup.calls.started, 0, "no duplicate call when the primary is healthy");
  });

  it("moves to the next model immediately on 503 and remembers the overload", async () => {
    const primary = model("primary", 5, "503");
    const backup = model("backup", 5);
    const chain = hedgedChain([primary.entry, backup.entry], { timeoutMs: 5_000, hedgeAfterMs: 10_000 });
    assert.equal(await chain.invoke([]), "backup");
    assert.ok(isCoolingDown("primary"));
    // Next request starts with the healthy model.
    const next = await hedgedChain([primary.entry, backup.entry], { timeoutMs: 5_000, hedgeAfterMs: 10_000 }).invoke([]);
    assert.equal(next, "backup");
    assert.equal(primary.calls.started, 1);
  });

  it("times out each model separately and rejects when all fail", async () => {
    const a = model("a", Infinity);
    const b = model("b", Infinity);
    const chain = hedgedChain([a.entry, b.entry], { timeoutMs: 50, hedgeAfterMs: 10_000 });
    await assert.rejects(chain.invoke([]));
    assert.equal(b.calls.started, 1, "fallback actually ran after the primary timed out");
  });

  it("honours caller cancellation", async () => {
    const controller = new AbortController();
    const a = model("a", Infinity);
    const pending = hedgedChain([a.entry], { timeoutMs: 5_000, hedgeAfterMs: 10_000 }).invoke([], { signal: controller.signal });
    controller.abort();
    await assert.rejects(pending);
  });
});
