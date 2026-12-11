import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isSameOrigin } from "./same-origin";

// What the app sees behind Coolify: its own URL is the container's, not the public one.
const CONTAINER_URL = "http://0.0.0.0:3000/api/billing/checkout";
const CONFIGURED = ["https://gehnaframe.in", undefined];

function req(headers: Record<string, string>, url = CONTAINER_URL) {
  return new Request(url, { method: "POST", headers });
}

describe("isSameOrigin", () => {
  it("accepts the public site behind the proxy (regression: every checkout was 403)", () => {
    assert.equal(isSameOrigin(req({ origin: "https://gehnaframe.in", host: "gehnaframe.in", "x-forwarded-proto": "https" }), CONFIGURED), true);
    assert.equal(isSameOrigin(req({ origin: "https://gehnaframe.in" }), CONFIGURED), true);
  });

  it("accepts the forwarded public host even without configuration", () => {
    assert.equal(isSameOrigin(req({ origin: "https://gehnaframe.in", "x-forwarded-host": "gehnaframe.in", "x-forwarded-proto": "https" }), []), true);
  });

  it("accepts local development", () => {
    assert.equal(isSameOrigin(req({ origin: "http://localhost:3000", host: "localhost:3000" }, "http://localhost:3000/api/billing/checkout"), []), true);
  });

  it("rejects other sites", () => {
    assert.equal(isSameOrigin(req({ origin: "https://evil.example", host: "gehnaframe.in", "x-forwarded-proto": "https" }), CONFIGURED), false);
    assert.equal(isSameOrigin(req({ origin: "https://gehnaframe.in.evil.example", host: "gehnaframe.in" }), CONFIGURED), false);
    assert.equal(isSameOrigin(req({ origin: "http://gehnaframe.in", host: "gehnaframe.in", "x-forwarded-proto": "https" }), CONFIGURED), false);
    assert.equal(isSameOrigin(req({ origin: "null" }), CONFIGURED), false);
  });

  it("allows requests without an Origin header (they still need a session)", () => {
    assert.equal(isSameOrigin(req({}), CONFIGURED), true);
  });
});
