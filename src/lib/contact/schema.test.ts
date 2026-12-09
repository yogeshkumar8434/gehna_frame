import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseContactMessage } from "./schema";

describe("contact form validation", () => {
  const valid = { name: "Asha Jewellers", email: "asha@example.com", topic: "Pricing & billing", message: "Do you offer an annual plan?" };

  it("accepts and trims a valid message", () => {
    const result = parseContactMessage({ ...valid, name: "  Asha Jewellers  " });
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.name, "Asha Jewellers");
  });

  it("reports one error per invalid field", () => {
    const result = parseContactMessage({ name: "A", email: "not-an-email", topic: "Spam", message: "hi" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.deepEqual(Object.keys(result.errors).sort(), ["email", "message", "name", "topic"]);
  });

  it("rejects very long messages", () => {
    const result = parseContactMessage({ ...valid, message: "x".repeat(4001) });
    assert.equal(result.ok, false);
  });
});
