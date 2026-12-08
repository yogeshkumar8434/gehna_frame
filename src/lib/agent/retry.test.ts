import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AgentError, OVERLOADED_MESSAGE, toAgentError } from "./errors";
import { backoffDelay, retryWithinBudget } from "./retry";

const overloaded = () => toAgentError(new Error('{"error":{"code":503,"message":"high demand"}}'), "generation_failed", "Image generation");

function clock() {
  let t = 0;
  return { now: () => t, sleep: async (ms: number) => void (t += ms) };
}

describe("retryWithinBudget", () => {
  it("maps provider overload to a friendly, retryable error", () => {
    const error = overloaded();
    assert.equal(error.code, "model_overloaded");
    assert.equal(error.message, OVERLOADED_MESSAGE);
    assert.equal(error.retryable, true);
    assert.equal(error.httpStatus, 503);
  });

  it("rides out a short overload spike", async () => {
    const c = clock();
    let calls = 0;
    const retries: number[] = [];
    const result = await retryWithinBudget(
      async () => {
        calls += 1;
        if (calls < 3) throw overloaded();
        return "image";
      },
      { budgetMs: 60_000, ...c, onRetry: ({ attempt }) => retries.push(attempt) },
    );
    assert.equal(result, "image");
    assert.equal(calls, 3);
    assert.deepEqual(retries, [1, 2]);
  });

  it("gives up once the time budget is spent", async () => {
    const c = clock();
    let calls = 0;
    await assert.rejects(
      retryWithinBudget(async () => {
        calls += 1;
        throw overloaded();
      }, { budgetMs: 20_000, ...c }),
      { code: "model_overloaded" },
    );
    assert.ok(calls >= 2 && calls <= 4, `calls=${calls}`);
    assert.ok(c.now() < 20_000);
  });

  it("does not retry non-transient errors", async () => {
    let calls = 0;
    await assert.rejects(
      retryWithinBudget(async () => {
        calls += 1;
        throw new AgentError("not_jewellery", "A cat.", 422);
      }, { budgetMs: 60_000, ...clock() }),
      { code: "not_jewellery" },
    );
    assert.equal(calls, 1);
  });

  it("backs off with jitter and caps the delay", () => {
    assert.equal(backoffDelay(1, () => 0.5), 3_000);
    assert.equal(backoffDelay(2, () => 0.5), 6_000);
    assert.equal(backoffDelay(10, () => 0.5), 15_000);
    assert.equal(backoffDelay(1, () => 0), 2_400);
  });
});
