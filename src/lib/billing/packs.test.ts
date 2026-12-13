import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadBillingConfig } from "./config";
import { packLabel, parsePurchaseRequest, resolvePack } from "./packs";
import { amountMatches } from "./amounts";

describe("one-time credit packs", () => {
  it("accepts only the trial pack and the three credit packs", () => {
    assert.deepEqual(parsePurchaseRequest({ kind: "trial" }), { kind: "trial" });
    assert.deepEqual(parsePurchaseRequest({ kind: "pack", planId: "growth" }), { kind: "pack", planId: "growth" });
    assert.equal(parsePurchaseRequest({ kind: "pack", planId: "platinum" }), "invalid_plan");
    assert.equal(parsePurchaseRequest({ kind: "pack" }), "invalid_plan");
    assert.equal(parsePurchaseRequest(null), "invalid_plan");
    assert.equal(parsePurchaseRequest("trial"), "invalid_plan");
  });

  it("refuses new monthly subscriptions and the retired top-up", () => {
    assert.equal(parsePurchaseRequest({ kind: "subscription", planId: "growth" }), "no_longer_offered");
    assert.equal(parsePurchaseRequest({ kind: "topup" }), "no_longer_offered");
  });

  it("prices packs from server config, never from the request", () => {
    const config = loadBillingConfig({});
    const body = { kind: "pack", planId: "studio", amount: 100, credits: 9999 };
    const request = parsePurchaseRequest(body);
    assert.notEqual(typeof request, "string");
    assert.deepEqual(resolvePack(config, request as Exclude<typeof request, string>), {
      pack: "plan",
      planId: "studio",
      priceInr: 5999,
      pricePaise: 599900,
      credits: 180,
    });
    assert.deepEqual(resolvePack(config, { kind: "pack", planId: "starter" }), { pack: "plan", planId: "starter", priceInr: 899, pricePaise: 89900, credits: 20 });
    assert.deepEqual(resolvePack(config, { kind: "pack", planId: "growth" }), { pack: "plan", planId: "growth", priceInr: 2499, pricePaise: 249900, credits: 65 });
  });

  it("prices the trial pack, and refuses it when switched off", () => {
    assert.deepEqual(resolvePack(loadBillingConfig({}), { kind: "trial" }), { pack: "trial", planId: null, priceInr: 149, pricePaise: 14900, credits: 3 });
    assert.equal(resolvePack(loadBillingConfig({ BILLING_TRIAL_CREDITS: "0" }), { kind: "trial" }), "trial_disabled");
  });

  it("follows env price overrides", () => {
    const config = loadBillingConfig({ BILLING_GROWTH_PRICE_INR: "1999", BILLING_GROWTH_CREDITS: "50" });
    assert.deepEqual(resolvePack(config, { kind: "pack", planId: "growth" }), { pack: "plan", planId: "growth", priceInr: 1999, pricePaise: 199900, credits: 50 });
  });

  it("only credits a pack payment of exactly the order amount, in INR", () => {
    const { pricePaise } = resolvePack(loadBillingConfig({}), { kind: "pack", planId: "growth" }) as { pricePaise: number };
    assert.equal(amountMatches({ amount: 249900, currency: "INR" }, pricePaise, "exact"), true);
    assert.equal(amountMatches({ amount: 249800, currency: "INR" }, pricePaise, "exact"), false);
    assert.equal(amountMatches({ amount: 250000, currency: "INR" }, pricePaise, "exact"), false);
    assert.equal(amountMatches({ amount: 249900, currency: "USD" }, pricePaise, "exact"), false);
  });

  it("labels ledger entries and invoices, including legacy orders", () => {
    const config = loadBillingConfig({});
    assert.equal(packLabel(config, { pack: "trial" }, "3 photo credits"), "Trial pack · 3 photo credits");
    assert.equal(packLabel(config, { pack: "plan", planId: "studio" }, "180 photo credits"), "Brand / Studio pack · 180 photo credits");
    assert.equal(packLabel(config, { pack: "plan", planId: "gone" }, "5 photo credits"), "Credit pack · 5 photo credits");
    // Top-up orders created before packs replaced it (pack missing on the oldest records).
    assert.equal(packLabel(config, { pack: "topup" }, "10 photo credits"), "Credit top-up · 10 photo credits");
    assert.equal(packLabel(config, {}, "10 photo credits"), "Credit top-up · 10 photo credits");
  });
});
