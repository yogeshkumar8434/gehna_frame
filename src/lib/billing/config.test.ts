import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createHmac } from "node:crypto";
import { crossedLowThreshold, findPlan, loadBillingConfig, savingsPercent } from "./config";
import { verifyOrderPayment, verifySubscriptionPayment, verifyWebhook } from "./razorpay";

describe("billing config", () => {
  it("has four plans and a top-up pack with placeholder defaults", () => {
    const config = loadBillingConfig({});
    assert.deepEqual(config.plans.map((p) => [p.id, p.priceInr, p.creditsPerMonth]), [
      ["starter", 499, 25],
      ["growth", 1499, 90],
      ["studio", 3999, 260],
      ["enterprise", 7999, 600],
    ]);
    assert.deepEqual(config.topUp, { priceInr: 199, credits: 8 });
    assert.equal(config.creditsPerImage, 1);
    assert.equal(config.lowCreditThreshold, 3);
    assert.equal(config.plans.filter((p) => p.recommended).length, 1);
  });

  it("gets cheaper per photo on bigger plans, and never advertises a fake saving", () => {
    const [starter, growth, studio] = loadBillingConfig({}).plans;
    assert.equal(savingsPercent(starter, starter), null);
    assert.equal(savingsPercent(growth, starter), 16);
    assert.equal(savingsPercent(studio, starter), 22);
    assert.equal(savingsPercent(loadBillingConfig({}).plans[3], starter), 33);
    assert.equal(savingsPercent({ priceInr: 600, creditsPerMonth: 25 }, starter), null);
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
    assert.deepEqual(config.topUp, { priceInr: 199, credits: 5 });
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
    assert.equal(config.trial.priceInr, 99);
    assert.ok(config.trial.enabled && config.trial.credits > 0);
    assert.deepEqual(loadBillingConfig({ BILLING_TRIAL_PRICE_INR: "149", BILLING_TRIAL_CREDITS: "4" }).trial, { priceInr: 149, credits: 4, enabled: true });
    assert.equal(loadBillingConfig({ BILLING_TRIAL_CREDITS: "0" }).trial.enabled, false);
    assert.throws(() => loadBillingConfig({ BILLING_TRIAL_PRICE_INR: "0" }));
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
