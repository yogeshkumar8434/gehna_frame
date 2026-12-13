/**
 * The single source of truth for pricing: credit packs, prices (INR and
 * paise), credits, badges, features, the trial pack and per-photo maths.
 * Every page, checkout and credit grant reads from here.
 *
 * Every pack is a ONE-TIME purchase (a Razorpay order): one payment, no
 * subscription, nothing renews, and credits never expire. Monthly plans are no
 * longer sold; subscriptions started before the switch keep renewing at the
 * price and credits stored on the subscription until they are cancelled
 * (see service.ts), and are never re-priced from this file.
 *
 * Defaults are the current price list; each value can be overridden with an
 * environment variable (below) so prices can change without a code release.
 * No server-only imports, so it can be unit-tested; never import it from a
 * Client Component (pass the resolved values down as props instead).
 */
import { RECOMMENDED_PLAN, type PlanId } from "@/content/plans";
import { pricingText, withResolution } from "@/i18n/messages/pricing";

export type { PlanId };
export const PLAN_IDS: PlanId[] = ["starter", "growth", "studio"];

/** A one-time credit pack (ids match the old monthly plans). */
export type BillingPlan = {
  id: PlanId;
  /** English name (checkout, invoices, admin). Pages show pricingText[locale].packs[id].name. */
  name: string;
  audience: string;
  idealFor: string;
  features: string[];
  /** Price in INR (whole rupees), paid once. */
  priceInr: number;
  /** The same price in paise, as charged by Razorpay. */
  pricePaise: number;
  /** Credits added once the payment succeeds. They never expire. */
  credits: number;
  /** @deprecated Packs are one-time: use `credits` (same value). Kept for older callers. */
  creditsPerMonth: number;
  interval: "one_time";
  recommended: boolean;
  /** "Most Popular", "Best Value", or null (English). */
  badge: string | null;
};

/** The legacy 10-credit top-up: no longer offered, kept so open orders still settle. */
export type TopUpPack = { priceInr: number; pricePaise: number; credits: number };

/** One-time trial pack: paid, never free, once per account, first purchase only. */
export type TrialPack = TopUpPack & { enabled: boolean; features: string[] };

export type BillingConfig = {
  currency: "INR";
  plans: BillingPlan[];
  /** Legacy top-up (not sold any more; see TopUpPack). */
  topUp: TopUpPack;
  trial: TrialPack;
  /** Credits charged per generated photo (refunded if no photo is delivered). */
  creditsPerImage: number;
  /** At or below this balance the user is reminded to buy more. */
  lowCreditThreshold: number;
  /** Output resolution promised on pricing pages (GEMINI_IMAGE_SIZE, default 2K). */
  resolution: string;
};

/**
 * Price list (December 2026), one-time packs. Per photo: Starter ₹44.95,
 * Growth ₹38.45, Brand / Studio ₹33.33; trial ₹149 for 3 (₹49.67).
 */
export const DEFAULT_PLANS: Record<PlanId, { priceInr: number; credits: number }> = {
  starter: { priceInr: 899, credits: 20 },
  growth: { priceInr: 2499, credits: 65 },
  studio: { priceInr: 5999, credits: 180 },
};

/** Paid trial: a low-risk way to try GehnaFrame (there is no free trial). */
export const TRIAL_DEFAULT = { priceInr: 149, credits: 3 };

/** Legacy top-up price, only used to settle top-up orders created before packs replaced it. */
export const TOPUP_DEFAULT = { priceInr: 499, credits: 10 };

export const toPaise = (inr: number) => Math.round(inr * 100);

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
 *   BILLING_STARTER_PRICE_INR / BILLING_STARTER_CREDITS   (one-time pack)
 *   BILLING_GROWTH_PRICE_INR  / BILLING_GROWTH_CREDITS    (one-time pack)
 *   BILLING_STUDIO_PRICE_INR  / BILLING_STUDIO_CREDITS    (one-time pack)
 *   BILLING_TRIAL_PRICE_INR   / BILLING_TRIAL_CREDITS  (BILLING_TRIAL_CREDITS=0 turns the trial pack off)
 *   BILLING_TOPUP_PRICE_INR   / BILLING_TOPUP_CREDITS  (legacy: only describe old top-up orders; not sold)
 *   BILLING_CREDITS_PER_IMAGE, BILLING_LOW_CREDIT_THRESHOLD
 *   GEMINI_IMAGE_SIZE (shown as the photo resolution; default 2K)
 * RAZORPAY_PLAN_* are no longer read: no new subscriptions are created.
 * There are no free sign-up credits.
 */
/** The output size advertised on pricing pages; matches what the image model is asked for. */
export function imageResolution(env: Env = process.env): string {
  const raw = env.GEMINI_IMAGE_SIZE?.trim().toUpperCase();
  return raw === "1K" || raw === "2K" || raw === "4K" ? raw : "2K";
}

export function loadBillingConfig(env: Env = process.env): BillingConfig {
  const resolution = imageResolution(env);
  const copy = pricingText.en;
  const plans = PLAN_IDS.map((id): BillingPlan => {
    const text = copy.packs[id];
    const key = id.toUpperCase();
    // Razorpay's minimum charge is ₹1.
    const priceInr = intEnv(env, `BILLING_${key}_PRICE_INR`, DEFAULT_PLANS[id].priceInr, 1);
    const credits = intEnv(env, `BILLING_${key}_CREDITS`, DEFAULT_PLANS[id].credits, 1);
    return {
      id,
      name: text.name,
      audience: text.audience,
      idealFor: text.idealFor,
      features: withResolution(text.features, resolution),
      priceInr,
      pricePaise: toPaise(priceInr),
      credits,
      creditsPerMonth: credits,
      interval: "one_time",
      recommended: id === RECOMMENDED_PLAN,
      badge: text.badge,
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
    },
    trial: {
      priceInr: trialPrice,
      pricePaise: toPaise(trialPrice),
      credits: trialCredits,
      enabled: trialCredits > 0,
      features: withResolution(copy.trialPack.features, resolution),
    },
    creditsPerImage: intEnv(env, "BILLING_CREDITS_PER_IMAGE", 1, 1),
    lowCreditThreshold: intEnv(env, "BILLING_LOW_CREDIT_THRESHOLD", 3),
    resolution,
  };
}

/** Lowest per-photo price across the packs, in INR (unrounded). */
export function lowestPricePerPhoto(config: Pick<BillingConfig, "plans">): number {
  return Math.min(...config.plans.map(pricePerPhoto));
}

/** "₹33" style: whole rupees, rounded down so the advertised "from" price is never above the real one. */
export function wholeRupeesFloor(inr: number): number {
  return Math.floor(inr);
}

/** Price of one photo in a pack, in INR (unrounded). */
export function pricePerPhoto(plan: Pick<BillingPlan, "priceInr" | "credits">): number {
  return plan.priceInr / plan.credits;
}

/**
 * Whole-percent saving per photo compared with `baseline` (normally the
 * entry pack), or null when there is no real saving to advertise.
 */
export function savingsPercent(
  plan: Pick<BillingPlan, "priceInr" | "credits">,
  baseline: Pick<BillingPlan, "priceInr" | "credits">,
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
