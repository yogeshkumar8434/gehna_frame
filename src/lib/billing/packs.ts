/**
 * One-time credit packs: what a checkout request is allowed to buy, and how a
 * paid pack is described on the ledger and invoice. Pure (no server imports),
 * so it is unit-tested.
 *
 * Packs are Razorpay orders: one payment, no subscription, credits never
 * expire. The price always comes from server config, never from the client.
 */
import { findPlan, type BillingConfig, type PlanId } from "./config";

/**
 * Stored on PaymentDoc.pack. "plan" is a pack sized like one of the
 * starter/growth/studio packs (planId says which); "topup" is the retired
 * 10-credit top-up, which is no longer sold but whose open orders still settle.
 */
export type PackKind = "trial" | "plan" | "topup";

/** What the browser may ask for at POST /api/billing/checkout. */
export type PurchaseRequest = { kind: "trial" } | { kind: "pack"; planId: PlanId };

export type ResolvedPack = { pack: PackKind; planId: PlanId | null; priceInr: number; pricePaise: number; credits: number };

export type PurchaseRejection = "invalid_plan" | "no_longer_offered" | "trial_disabled";

/**
 * Validate a checkout request body. Retired kinds ("topup", "subscription")
 * are refused with "no_longer_offered" so an old open tab can't start one.
 */
export function parsePurchaseRequest(body: unknown): PurchaseRequest | PurchaseRejection {
  const { kind, planId } = (body && typeof body === "object" ? body : {}) as { kind?: unknown; planId?: unknown };
  if (kind === "trial") return { kind: "trial" };
  if (kind === "pack" && (planId === "starter" || planId === "growth" || planId === "studio")) return { kind: "pack", planId };
  if (kind === "topup" || kind === "subscription") return "no_longer_offered";
  return "invalid_plan";
}

/** Price and credits for a purchase, from server config. */
export function resolvePack(config: BillingConfig, request: PurchaseRequest): ResolvedPack | PurchaseRejection {
  if (request.kind === "trial") {
    if (!config.trial.enabled) return "trial_disabled";
    return { pack: "trial", planId: null, priceInr: config.trial.priceInr, pricePaise: config.trial.pricePaise, credits: config.trial.credits };
  }
  const plan = findPlan(config, request.planId);
  if (!plan) return "invalid_plan";
  return { pack: "plan", planId: plan.id, priceInr: plan.priceInr, pricePaise: plan.pricePaise, credits: plan.credits };
}

/**
 * Ledger / invoice line for a paid one-time order:
 * "Trial pack · 3 photo credits", "Growth pack · 65 photo credits",
 * "Credit top-up · 10 photo credits" (legacy orders).
 */
export function packLabel(config: BillingConfig, payment: { pack?: PackKind | null; planId?: string | null }, amount: string): string {
  if (payment.pack === "trial") return `Trial pack · ${amount}`;
  if (payment.pack === "plan") {
    const name = (payment.planId && findPlan(config, payment.planId)?.name) || "Credit";
    return `${name} pack · ${amount}`;
  }
  return `Credit top-up · ${amount}`;
}
