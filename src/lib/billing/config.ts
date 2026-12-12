/**
 * The single source of truth for pricing: plans, prices (INR and paise),
 * credits, billing interval, badges, features, top-up and trial packs, and
 * per-photo maths. Every page, checkout and credit grant reads from here.
 *
 * Defaults are the current price list; each value can be overridden with an
 * environment variable (below) so prices can change without a code release.
 * No server-only imports, so it can be unit-tested; never import it from a
 * Client Component (pass the resolved values down as props instead).
 *
 * Existing subscriptions are unaffected by price changes: each subscription
 * stores the price and credits agreed when it started, and renewals use those.
 */
import { PLAN_COPY, TOPUP_FEATURES, TRIAL_FEATURES, type PlanId } from "@/content/plans";

export type { PlanId };
export const PLAN_IDS: PlanId[] = ["starter", "growth", "studio"];

export type BillingInterval = "monthly";

export type BillingPlan = {
  id: PlanId;
  name: string;
  audience: string;
  idealFor: string;
  features: string[];
  /** Monthly price in INR (whole rupees). */
  priceInr: number;
  /** The same price in paise, as charged by Razorpay. */
  pricePaise: number;
  /** Credits added on every successful monthly payment. */
  creditsPerMonth: number;
  interval: BillingInterval;
  recommended: boolean;
  /** "Most Popular", "Best Value", or null. */
  badge: string | null;
  /**
   * Optional Razorpay plan id to use (RAZORPAY_PLAN_<ID>), e.g. one created in
   * the Razorpay dashboard. Its amount is checked before use. When unset, a
   * matching Razorpay plan is created on the first subscription at this price.
   */
  razorpayPlanId: string | null;
};

export type TopUpPack = { priceInr: number; pricePaise: number; credits: number; features: string[] };

/** One-time trial pack: paid, never free, and once per account. */
export type TrialPack = TopUpPack & { enabled: boolean };

export type BillingConfig = {
  currency: "INR";
  plans: BillingPlan[];
  topUp: TopUpPack;
  trial: TrialPack;
  /** Credits charged per generated photo (refunded if no photo is delivered). */
  creditsPerImage: number;
  /** At or below this balance the user is reminded to top up. */
  lowCreditThreshold: number;
  /** Output resolution promised on pricing pages (GEMINI_IMAGE_SIZE, default 2K). */
  resolution: string;
};

/**
 * Price list (December 2026). Per photo: Starter ₹44.95, Growth ₹38.45,
 * Brand / Studio ₹33.33; top-up ₹49.90; trial ₹149 for 3 (₹49.67).
 */
export const DEFAULT_PLANS: Record<PlanId, { priceInr: number; credits: number }> = {
  starter: { priceInr: 899, credits: 20 },
  growth: { priceInr: 2499, credits: 65 },
  studio: { priceInr: 5999, credits: 180 },
};

/** Paid trial: a low-risk way to try GehnaFrame (there is no free trial). */
export const TRIAL_DEFAULT = { priceInr: 149, credits: 3 };

export const TOPUP_DEFAULT = { priceInr: 499, credits: 10 };

export const toPaise = (inr: number) => Math.round(inr * 100);

const RAZORPAY_PLAN_ID = /^plan_[A-Za-z0-9]{6,40}$/;

type Env = Record<string, string | undefined>;

function intEnv(env: Env, name: string, fallback: number, min = 0): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min) {
    throw new Error(`${name} must be a whole number ≥ ${min}.`);
  }
  return value;
}

/**
 * Env variables (all optional):
 *   BILLING_STARTER_PRICE_INR / BILLING_STARTER_CREDITS
 *   BILLING_GROWTH_PRICE_INR  / BILLING_GROWTH_CREDITS
 *   BILLING_STUDIO_PRICE_INR  / BILLING_STUDIO_CREDITS
 *   BILLING_TOPUP_PRICE_INR   / BILLING_TOPUP_CREDITS
 *   BILLING_TRIAL_PRICE_INR   / BILLING_TRIAL_CREDITS  (BILLING_TRIAL_CREDITS=0 turns the trial pack off)
 *   BILLING_CREDITS_PER_IMAGE, BILLING_LOW_CREDIT_THRESHOLD
 *   RAZORPAY_PLAN_STARTER / RAZORPAY_PLAN_GROWTH / RAZORPAY_PLAN_STUDIO (optional pinned Razorpay plan ids)
 *   GEMINI_IMAGE_SIZE (shown as the photo resolution; default 2K)
 * There are no free sign-up credits.
 */
/** The output size advertised on pricing pages; matches what the image model is asked for. */
export function imageResolution(env: Env = process.env): string {
  const raw = env.GEMINI_IMAGE_SIZE?.trim().toUpperCase();
  return raw === "1K" || raw === "2K" || raw === "4K" ? raw : "2K";
}

const withResolution = (lines: string[], resolution: string) => lines.map((line) => line.replaceAll("{resolution}", resolution));

export function loadBillingConfig(env: Env = process.env): BillingConfig {
  const resolution = imageResolution(env);
  const plans = PLAN_IDS.map((id): BillingPlan => {
    const copy = PLAN_COPY.find((plan) => plan.id === id)!;
    const key = id.toUpperCase();
    // Razorpay's minimum charge is ₹1.
    const priceInr = intEnv(env, `BILLING_${key}_PRICE_INR`, DEFAULT_PLANS[id].priceInr, 1);
    const pinned = env[`RAZORPAY_PLAN_${key}`]?.trim();
    if (pinned && !RAZORPAY_PLAN_ID.test(pinned)) throw new Error(`RAZORPAY_PLAN_${key} must look like plan_XXXXXXXX.`);
    return {
      id,
      name: copy.name,
      audience: copy.audience,
      idealFor: copy.idealFor,
      features: withResolution(copy.features, resolution),
      priceInr,
      pricePaise: toPaise(priceInr),
      creditsPerMonth: intEnv(env, `BILLING_${key}_CREDITS`, DEFAULT_PLANS[id].credits, 1),
      interval: "monthly",
      recommended: !!copy.recommended,
      badge: copy.badge ?? null,
      razorpayPlanId: pinned || null,
    };
  });
  const topUpPrice = intEnv(env, "BILLING_TOPUP_PRICE_INR", TOPUP_DEFAULT.priceInr, 1);
  const trialPrice = intEnv(env, "BILLING_TRIAL_PRICE_INR", TRIAL_DEFAULT.priceInr, 1);
  const trialCredits = intEnv(env, "BILLING_TRIAL_CREDITS", TRIAL_DEFAULT.credits, 0);
  return {
    currency: "INR",
    plans,
    topUp: {
      priceInr: topUpPrice,
      pricePaise: toPaise(topUpPrice),
      credits: intEnv(env, "BILLING_TOPUP_CREDITS", TOPUP_DEFAULT.credits, 1),
      features: withResolution(TOPUP_FEATURES, resolution),
    },
    trial: {
      priceInr: trialPrice,
      pricePaise: toPaise(trialPrice),
      credits: trialCredits,
      enabled: trialCredits > 0,
      features: withResolution(TRIAL_FEATURES, resolution),
    },
    creditsPerImage: intEnv(env, "BILLING_CREDITS_PER_IMAGE", 1, 1),
    lowCreditThreshold: intEnv(env, "BILLING_LOW_CREDIT_THRESHOLD", 3),
    resolution,
  };
}

/** Lowest per-photo price across monthly plans, in INR (unrounded). */
export function lowestPricePerPhoto(config: Pick<BillingConfig, "plans">): number {
  return Math.min(...config.plans.map(pricePerPhoto));
}

/** "₹33" style: whole rupees, rounded down so the advertised "from" price is never above the real one. */
export function wholeRupeesFloor(inr: number): number {
  return Math.floor(inr);
}

/** Price of one photo on a plan, in INR (unrounded). */
export function pricePerPhoto(plan: Pick<BillingPlan, "priceInr" | "creditsPerMonth">): number {
  return plan.priceInr / plan.creditsPerMonth;
}

/**
 * Whole-percent saving per photo compared with `baseline` (normally the
 * cheapest plan), or null when there is no real saving to advertise.
 */
export function savingsPercent(
  plan: Pick<BillingPlan, "priceInr" | "creditsPerMonth">,
  baseline: Pick<BillingPlan, "priceInr" | "creditsPerMonth">,
): number | null {
  const saving = Math.floor((1 - pricePerPhoto(plan) / pricePerPhoto(baseline)) * 100);
  return saving >= 1 ? saving : null;
}

export function findPlan(config: BillingConfig, id: unknown): BillingPlan | undefined {
  return config.plans.find((plan) => plan.id === id);
}

/** True when the balance crossed from above the threshold to at/below it. */
export function crossedLowThreshold(before: number, after: number, threshold: number): boolean {
  return before > threshold && after <= threshold;
}
