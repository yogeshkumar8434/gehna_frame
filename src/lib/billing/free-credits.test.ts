import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import { loadBillingConfig } from "./config";
import { clampFree, eligibleForSignupCredits, grantKeyForEmail, splitDebit } from "./free-credits";
import { applyWatermark, watermarkPlacement, watermarkSvg } from "@/lib/branding/watermark";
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
  it("is one logo in the bottom-right corner, drawn from paths (no fonts needed)", () => {
    const place = watermarkPlacement(1200, 1500);
    assert.ok(place.plate.left + place.plate.width <= 1200 && place.plate.left > 1200 / 2, "right half");
    assert.ok(place.plate.top + place.plate.height <= 1500 && place.plate.top > 1500 * 0.85, "bottom edge");
    assert.ok(place.plate.width < 1200 * 0.35, "a corner mark, not a band across the photo");
    const svg = watermarkSvg(place, false);
    assert.ok(!svg.includes("<text"), "no <text>: the server has no fonts");
    assert.ok(svg.includes("<path"));
  });

  it("adds the logo in the corner and leaves the rest of the photo untouched", async () => {
    const plain = { r: 40, g: 40, b: 60 };
    const photo = await sharp({ create: { width: 800, height: 1000, channels: 3, background: plain } }).png().toBuffer();
    const marked = await applyWatermark(photo);
    const meta = await sharp(marked).metadata();
    assert.equal(meta.format, "png");
    assert.equal(meta.width, 800);
    assert.equal(meta.height, 1000);
    const { plate } = watermarkPlacement(800, 1000);
    const corner = await sharp(marked).extract({ left: plate.left, top: plate.top, width: plate.width, height: plate.height }).stats();
    assert.ok(corner.channels[0].max > 150, `logo visible in the corner (max ${corner.channels[0].max})`);
    // Only pixels inside the corner plate changed; the jewellery area is exactly the original.
    const { data, info } = await sharp(marked).raw().toBuffer({ resolveWithObject: true });
    let outside = 0;
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        const inPlate = x >= plate.left && x < plate.left + plate.width && y >= plate.top && y < plate.top + plate.height;
        if (!inPlate && data[(y * info.width + x) * info.channels] !== plain.r) outside++;
      }
    }
    assert.equal(outside, 0, "no changes outside the corner logo");
  });

  it("keeps JPEG as JPEG and throws on something that isn't an image", async () => {
    const jpeg = await sharp({ create: { width: 300, height: 300, channels: 3, background: { r: 240, g: 235, b: 225 } } }).jpeg().toBuffer();
    assert.equal((await sharp(await applyWatermark(jpeg)).metadata()).format, "jpeg");
    assert.ok((await applyWatermark(tinyPng(64, 64))).length > 0, "tiny photos still work");
    await assert.rejects(applyWatermark(Buffer.from("not an image")));
  });
});
