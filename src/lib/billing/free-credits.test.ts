import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import { loadBillingConfig } from "./config";
import { clampFree, eligibleForSignupCredits, grantKeyForEmail, splitDebit } from "./free-credits";
import { applyWatermark, textPath, watermarkSvg } from "@/lib/branding/watermark";
import { tinyPng } from "@/lib/storage/test-images";

describe("free sign-up credits: config", () => {
  it("grants 2 free credits by default, from the launch date", () => {
    const config = loadBillingConfig({});
    assert.equal(config.freeSignupCredits, 2);
    assert.equal(config.freeSignupSince.toISOString(), "2026-12-23T18:30:00.000Z");
  });

  it("can be changed or turned off with env variables", () => {
    assert.equal(loadBillingConfig({ BILLING_FREE_SIGNUP_CREDITS: "0" }).freeSignupCredits, 0);
    assert.equal(loadBillingConfig({ BILLING_FREE_SIGNUP_CREDITS: "5" }).freeSignupCredits, 5);
    assert.throws(() => loadBillingConfig({ BILLING_FREE_SIGNUP_CREDITS: "-1" }));
    assert.throws(() => loadBillingConfig({ BILLING_FREE_SIGNUP_SINCE: "not a date" }));
  });

  it("keeps the trial pack configured (hidden by the PostHog flag, not deleted)", () => {
    const { trial } = loadBillingConfig({});
    assert.equal(trial.enabled, true);
    assert.equal(trial.priceInr, 149);
  });
});

describe("free sign-up credits: who gets them", () => {
  const config = { freeSignupCredits: 2, freeSignupSince: new Date("2026-12-24T00:00:00+05:30") };
  const newUser = { emailVerified: true, createdAt: new Date("2026-12-24T10:00:00+05:30") };

  it("only verified accounts created after launch", () => {
    assert.equal(eligibleForSignupCredits(newUser, config), true);
    assert.equal(eligibleForSignupCredits({ ...newUser, emailVerified: false }, config), false);
    assert.equal(eligibleForSignupCredits({ ...newUser, createdAt: new Date("2026-12-01") }, config), false);
    assert.equal(eligibleForSignupCredits({ ...newUser, createdAt: "2026-12-25T00:00:00Z" }, config), true);
    assert.equal(eligibleForSignupCredits(newUser, { ...config, freeSignupCredits: 0 }), false);
  });

  it("one grant per email: case, +tags and Gmail dots map to the same key", () => {
    const key = grantKeyForEmail("Shree.Ganesh@gmail.com");
    assert.equal(key, "shreeganesh@gmail.com");
    for (const variant of [" shreeganesh@GMAIL.com ", "shree.ganesh+2@gmail.com", "s.h.r.e.e.ganesh@googlemail.com"]) {
      assert.equal(grantKeyForEmail(variant), key, variant);
    }
    // Dots matter outside Gmail.
    assert.notEqual(grantKeyForEmail("a.b@example.com"), grantKeyForEmail("ab@example.com"));
    assert.equal(grantKeyForEmail("a+x@example.com"), "a@example.com");
    for (const bad of ["", "nope", "@x.com", "a@", "+tag@gmail.com"]) assert.equal(grantKeyForEmail(bad), null, bad);
  });
});

describe("free sign-up credits: spending", () => {
  it("spends paid credits first, free credits only when no paid ones are left", () => {
    assert.deepEqual(splitDebit(2, 2, 1), { paid: 0, free: 1 }); // only free: watermarked
    assert.deepEqual(splitDebit(5, 2, 1), { paid: 1, free: 0 }); // has paid: clean
    assert.deepEqual(splitDebit(3, 2, 2), { paid: 1, free: 1 }); // mixed cost
    assert.deepEqual(splitDebit(10, 0, 1), { paid: 1, free: 0 });
    assert.deepEqual(splitDebit(0, 0, 1), { paid: 0, free: 0 });
  });

  it("never counts more free credits than the balance", () => {
    assert.equal(clampFree(1, 2), 1);
    assert.equal(clampFree(5, undefined), 0);
    assert.equal(clampFree(0, 2), 0);
    assert.deepEqual(splitDebit(1, 5, 1), { paid: 0, free: 1 });
  });
});

describe("GehnaFrame watermark", () => {
  it("draws GEHNAFRAME from paths (no fonts needed)", () => {
    const [d, width] = textPath("GEHNAFRAME");
    assert.ok(d.length > 100);
    assert.ok(width > 100);
    assert.throws(() => textPath("GEHNAFRAME!"));
    const svg = watermarkSvg(1200, 1500);
    assert.ok(!svg.includes("<text"), "no <text>: the server has no fonts");
    assert.ok(svg.includes("<path"));
  });

  it("changes the pixels visibly and keeps format and size", async () => {
    const photo = await sharp({ create: { width: 800, height: 1000, channels: 3, background: { r: 40, g: 40, b: 60 } } }).jpeg().toBuffer();
    const marked = await applyWatermark(photo);
    const meta = await sharp(marked).metadata();
    assert.equal(meta.format, "jpeg");
    assert.equal(meta.width, 800);
    assert.equal(meta.height, 1000);
    // The bottom band is mostly white strokes on a dark strip: clearly brighter than the plain photo's max.
    const band = await sharp(marked).extract({ left: 200, top: 960, width: 400, height: 40 }).stats();
    assert.ok(band.channels[0].max > 200, `band has white text (max ${band.channels[0].max})`);
    // And the tiles reach the middle of the photo.
    const middle = await sharp(marked).extract({ left: 0, top: 300, width: 800, height: 400 }).stats();
    assert.ok(middle.channels[0].max > 90, `tiles across the photo (max ${middle.channels[0].max})`);
  });

  it("keeps PNG as PNG and throws on something that isn't an image", async () => {
    const marked = await applyWatermark(tinyPng(64, 64));
    assert.equal((await sharp(marked).metadata()).format, "png");
    await assert.rejects(applyWatermark(Buffer.from("not an image")));
  });
});
