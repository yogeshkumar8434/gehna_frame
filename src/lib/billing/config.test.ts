import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createHmac } from "node:crypto";
import {
  crossedLowThreshold,
  findPlan,
  loadBillingConfig,
  lowestPricePerPhoto,
  pricePerPhoto,
  savingsPercent,
  toPaise,
  wholeRupeesFloor,
} from "./config";
import { PLAN_COPY, PLAN_INCLUSIONS, TOPUP_FEATURES, TRIAL_FEATURES } from "@/content/plans";
import { estimateImageCostUsd } from "@/lib/monitoring/ai-costs";
import { imageDimensions } from "@/lib/storage/image-integrity";
import { verifyOrderPayment, verifySubscriptionPayment, verifyWebhook } from "./razorpay";

describe("billing config", () => {
  it("has the December 2026 price list by default", () => {
    const config = loadBillingConfig({});
    assert.deepEqual(config.plans.map((p) => [p.id, p.name, p.priceInr, p.pricePaise, p.creditsPerMonth, p.interval, p.badge]), [
      ["starter", "Starter", 899, 89900, 20, "monthly", null],
      ["growth", "Growth", 2499, 249900, 65, "monthly", "Most Popular"],
      ["studio", "Brand / Studio", 5999, 599900, 180, "monthly", "Best Value"],
    ]);
    assert.equal(config.topUp.priceInr, 499);
    assert.equal(config.topUp.pricePaise, 49900);
    assert.equal(config.topUp.credits, 10);
    assert.equal(config.trial.priceInr, 149);
    assert.equal(config.trial.pricePaise, 14900);
    assert.equal(config.trial.credits, 3);
    assert.equal(config.resolution, "2K");
    assert.equal(config.creditsPerImage, 1);
    assert.equal(config.lowCreditThreshold, 3);
    assert.equal(config.plans.filter((p) => p.recommended).length, 1);
  });

  it("gets cheaper per photo on bigger plans, and never advertises a fake saving", () => {
    const [starter, growth, studio] = loadBillingConfig({}).plans;
    assert.equal(savingsPercent(starter, starter), null);
    assert.equal(savingsPercent(growth, starter), 14);
    assert.equal(savingsPercent(studio, starter), 25);
    assert.equal(savingsPercent({ priceInr: 1000, creditsPerMonth: 20 }, starter), null);
  });

  it("reads every number from the environment", () => {
    const config = loadBillingConfig({
      BILLING_GROWTH_PRICE_INR: "1999",
      BILLING_GROWTH_CREDITS: "100",
      BILLING_TOPUP_PRICE_INR: "199",
      BILLING_TOPUP_CREDITS: "5",
      BILLING_CREDITS_PER_IMAGE: "2",
      BILLING_LOW_CREDIT_THRESHOLD: "5",
    });
    assert.equal(findPlan(config, "growth")?.priceInr, 1999);
    assert.equal(findPlan(config, "growth")?.creditsPerMonth, 100);
    assert.equal(config.topUp.priceInr, 199);
    assert.equal(config.topUp.pricePaise, 19900);
    assert.equal(config.topUp.credits, 5);
    assert.equal(config.creditsPerImage, 2);
    assert.equal(config.lowCreditThreshold, 5);
  });

  it("rejects invalid numbers instead of silently charging the wrong price", () => {
    assert.throws(() => loadBillingConfig({ BILLING_STARTER_PRICE_INR: "abc" }), /BILLING_STARTER_PRICE_INR/);
    assert.throws(() => loadBillingConfig({ BILLING_STARTER_PRICE_INR: "0" }), /BILLING_STARTER_PRICE_INR/);
    assert.throws(() => loadBillingConfig({ BILLING_CREDITS_PER_IMAGE: "1.5" }), /BILLING_CREDITS_PER_IMAGE/);
  });

  it("has a paid one-time trial pack that env can resize or switch off", () => {
    const config = loadBillingConfig({});
    assert.equal(config.trial.priceInr, 149);
    assert.ok(config.trial.enabled && config.trial.credits > 0);
    const resized = loadBillingConfig({ BILLING_TRIAL_PRICE_INR: "199", BILLING_TRIAL_CREDITS: "4" }).trial;
    assert.deepEqual([resized.priceInr, resized.pricePaise, resized.credits, resized.enabled], [199, 19900, 4, true]);
    assert.equal(loadBillingConfig({ BILLING_TRIAL_CREDITS: "0" }).trial.enabled, false);
    assert.throws(() => loadBillingConfig({ BILLING_TRIAL_PRICE_INR: "0" }));
  });

  it("computes per-photo prices from the config, never hardcoded", () => {
    const config = loadBillingConfig({});
    const [starter, growth, studio] = config.plans;
    assert.equal(pricePerPhoto(starter).toFixed(2), "44.95");
    assert.equal(pricePerPhoto(growth).toFixed(2), "38.45");
    assert.equal(pricePerPhoto(studio).toFixed(2), "33.33");
    // "From ₹33 per photo": rounded down, so never above the real price.
    assert.equal(wholeRupeesFloor(lowestPricePerPhoto(config)), 33);
    assert.equal(wholeRupeesFloor(lowestPricePerPhoto(loadBillingConfig({ BILLING_STUDIO_PRICE_INR: "7200" }))), 38);
  });

  it("converts rupees to paise exactly", () => {
    assert.equal(toPaise(149), 14900);
    assert.equal(toPaise(5999), 599900);
    for (const plan of loadBillingConfig({}).plans) assert.equal(plan.pricePaise, plan.priceInr * 100);
  });

  it("validates pinned Razorpay plan ids", () => {
    assert.equal(loadBillingConfig({ RAZORPAY_PLAN_GROWTH: "plan_Abc123XYZ" }).plans[1].razorpayPlanId, "plan_Abc123XYZ");
    assert.equal(loadBillingConfig({}).plans[1].razorpayPlanId, null);
    assert.throws(() => loadBillingConfig({ RAZORPAY_PLAN_GROWTH: "sub_123" }), /RAZORPAY_PLAN_GROWTH/);
  });

  it("fills the advertised resolution into features from GEMINI_IMAGE_SIZE", () => {
    assert.ok(loadBillingConfig({}).plans[0].features.some((f) => f.includes("2K")));
    assert.ok(loadBillingConfig({ GEMINI_IMAGE_SIZE: "4k" }).plans[0].features.some((f) => f.includes("4K")));
    assert.ok(loadBillingConfig({}).plans.every((p) => p.features.every((f) => !f.includes("{"))));
  });

  it("never advertises features that are not built, and never uses em dashes", () => {
    const copy = JSON.stringify([PLAN_COPY, PLAN_INCLUSIONS, TRIAL_FEATURES, TOPUP_FEATURES]);
    assert.doesNotMatch(copy, /priority|dedicated|24\/7|unlimited|4K/i);
    assert.doesNotMatch(copy, /\u2014/);
  });

  it("ignores unknown plan ids", () => {
    assert.equal(findPlan(loadBillingConfig({}), "platinum"), undefined);
  });

  it("detects the moment the balance becomes low (once)", () => {
    assert.equal(crossedLowThreshold(4, 3, 3), true);
    assert.equal(crossedLowThreshold(3, 2, 3), false);
    assert.equal(crossedLowThreshold(10, 9, 3), false);
  });
});

describe("razorpay signatures", () => {
  const secret = "test_secret";
  const sign = (data: string) => createHmac("sha256", secret).update(data).digest("hex");

  it("verifies order payments as order_id|payment_id", () => {
    assert.equal(verifyOrderPayment(secret, "order_1", "pay_1", sign("order_1|pay_1")), true);
    assert.equal(verifyOrderPayment(secret, "order_1", "pay_1", sign("pay_1|order_1")), false);
    assert.equal(verifyOrderPayment(secret, "order_2", "pay_1", sign("order_1|pay_1")), false);
  });

  it("verifies subscription payments as payment_id|subscription_id", () => {
    assert.equal(verifySubscriptionPayment(secret, "sub_1", "pay_1", sign("pay_1|sub_1")), true);
    assert.equal(verifySubscriptionPayment(secret, "sub_1", "pay_1", sign("sub_1|pay_1")), false);
  });

  it("verifies webhooks against the raw body and rejects malformed signatures", () => {
    const body = '{"event":"order.paid"}';
    assert.equal(verifyWebhook(secret, body, sign(body)), true);
    assert.equal(verifyWebhook(secret, body + " ", sign(body)), false);
    assert.equal(verifyWebhook(secret, body, null), false);
    assert.equal(verifyWebhook(secret, body, "zz"), false);
    assert.equal(verifyWebhook(secret, body, sign(body).slice(0, 10)), false);
  });
});

describe("generation cost estimate", () => {
  it("uses the configured price table and never guesses", () => {
    const env = { AI_IMAGE_COST_USD: '{"model-a": 0.101, "bad": "x"}' };
    assert.equal(estimateImageCostUsd("model-a", env), 0.101);
    assert.equal(estimateImageCostUsd("model-b", env), null);
    assert.equal(estimateImageCostUsd("bad", env), null);
    assert.equal(estimateImageCostUsd("model-a", { AI_IMAGE_COST_USD: "not json" }), null);
    assert.equal(estimateImageCostUsd("model-a", {}), null);
  });
});

describe("image dimensions", () => {
  it("reads the pixel size of a PNG header", () => {
    const png = Buffer.alloc(40);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png);
    png.write("IHDR", 12, "ascii");
    png.writeUInt32BE(1792, 16);
    png.writeUInt32BE(2240, 20);
    assert.deepEqual(imageDimensions(png), { width: 1792, height: 2240 });
  });

  it("reads the pixel size of a JPEG SOF marker", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x08, 0x00, 0x08, 0x00, 0x03, 0, 0, 0, 0]);
    assert.deepEqual(imageDimensions(jpeg), { width: 2048, height: 2048 });
  });

  it("returns null for data it can't read", () => {
    assert.equal(imageDimensions(Buffer.from("hello world")), null);
  });
});

describe("payment amount validation", () => {
  it("requires orders to match exactly, in INR", async () => {
    const { amountMatches } = await import("./amounts");
    assert.equal(amountMatches({ amount: 49900, currency: "INR" }, 49900), true);
    assert.equal(amountMatches({ amount: 100, currency: "INR" }, 49900), false);
    assert.equal(amountMatches({ amount: 99900, currency: "INR" }, 49900), false);
    assert.equal(amountMatches({ amount: 49900, currency: "USD" }, 49900), false);
    assert.equal(amountMatches({}, 49900), true);
  });

  it("credits subscription charges that cover the agreed amount, holds lower ones", async () => {
    const { amountMatches } = await import("./amounts");
    // A legacy ₹499 subscriber renewing at their agreed price.
    assert.equal(amountMatches({ amount: 49900 }, 49900, "at_least"), true);
    assert.equal(amountMatches({ amount: 89900 }, 89900, "at_least"), true);
    assert.equal(amountMatches({ amount: 100 }, 89900, "at_least"), false);
    assert.equal(amountMatches({ amount: 89900, currency: "USD" }, 89900, "at_least"), false);
  });
});
