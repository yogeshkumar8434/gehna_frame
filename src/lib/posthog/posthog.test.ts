import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanitizeProperties, sanitizeUrl, scrubContext } from "./config";
import { coerceFlag, FEATURE_FLAGS } from "./flags";
import { getServerFlag } from "./flags-server";
import { captureServerEvent, captureServerException, getPostHogServer } from "./server";
import { trackAttrs } from "./events";

describe("sanitizeUrl", () => {
  it("redacts tokens, codes and payment ids but keeps safe params", () => {
    const out = sanitizeUrl("https://gehnaframe.in/reset-password?token=abc123&utm_source=ig&razorpay_payment_id=pay_1");
    assert.equal(out, "https://gehnaframe.in/reset-password?token=%5Bredacted%5D&utm_source=ig&razorpay_payment_id=%5Bredacted%5D");
  });

  it("handles relative paths and presigned S3 signatures", () => {
    assert.equal(sanitizeUrl("/create?type=ring"), "/create?type=ring");
    assert.match(sanitizeUrl("/x?X-Amz-Signature=deadbeef&X-Amz-Credential=AKIA"), /X-Amz-Signature=%5Bredacted%5D&X-Amz-Credential=%5Bredacted%5D/);
  });

  it("leaves plain URLs untouched and never throws", () => {
    assert.equal(sanitizeUrl("https://gehnaframe.in/"), "https://gehnaframe.in/");
    assert.equal(sanitizeUrl(""), "");
  });

  it("sanitizes URL-like event properties, including $set", () => {
    const props: Record<string, unknown> = {
      $current_url: "https://gehnaframe.in/verify-email?token=t",
      $referrer: "https://accounts.google.com/?code=c",
      $set: { $initial_current_url: "https://gehnaframe.in/?email=a@b.c" },
      style: "royal_rajasthan",
    };
    sanitizeProperties(props);
    assert.doesNotMatch(JSON.stringify(props), /token=t|code=c|a@b\.c/);
    assert.equal(props.style, "royal_rajasthan");
  });
});

describe("scrubContext", () => {
  it("redacts secret-looking keys and query strings", () => {
    const out = scrubContext({ authorization: "Bearer x", apiKey: "k", path: "/api/x?token=1", count: 3, nested: { a: 1 } });
    assert.equal(out.authorization, "[redacted]");
    assert.equal(out.apiKey, "[redacted]");
    assert.equal(out.path, "/api/x?token=%5Bredacted%5D");
    assert.equal(out.count, 3);
    assert.equal(typeof out.nested, "string");
  });
});

describe("feature flags", () => {
  it("falls back to safe defaults for missing or unknown values", () => {
    assert.equal(coerceFlag("pause-generation", undefined), false);
    assert.equal(coerceFlag("pause-generation", true), true);
    assert.equal(coerceFlag("exp-hero-cta", "test"), "test");
    assert.equal(coerceFlag("exp-hero-cta", "bogus"), FEATURE_FLAGS["exp-hero-cta"].default);
  });

  it("defaults every kill switch to off", () => {
    for (const key of ["pause-generation", "pause-checkout", "pause-google-sign-in", "pause-email-sign-in", "pause-sign-ups", "pause-onboarding", "pause-trial-pack", "pause-enquiries", "site-announcement"] as const) {
      assert.equal(coerceFlag(key, undefined), false, key);
    }
  });

  it("returns defaults on the server when PostHog is not configured", async () => {
    assert.equal(await getServerFlag("pause-generation", "user_1"), false);
    assert.equal(await getServerFlag("exp-hero-cta"), "control");
  });
});

describe("server client without a token", () => {
  it("is a silent no-op", () => {
    assert.equal(getPostHogServer(), null);
    captureServerEvent("u1", "user_logged_in", {});
    captureServerException(new Error("boom"), { component: "test" });
  });
});

describe("trackAttrs", () => {
  it("serialises event name and properties as data attributes", () => {
    assert.deepEqual(trackAttrs("cta_clicked", { cta: "create", location: "hero" }), {
      "data-track": "cta_clicked",
      "data-track-props": '{"cta":"create","location":"hero"}',
    });
  });
});
