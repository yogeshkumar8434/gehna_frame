/**
 * Plans, prices and credit rules — all configurable through environment
 * variables so they can change without a code release. No server-only imports,
 * so it can be unit-tested; never import it from a Client Component (pass the
 * resolved values down as props instead).
 *
 * Prices are whole rupees (INR). Razorpay amounts are in paise (× 100).
 */
import { PLAN_COPY, type PlanId } from "@/content/plans";

export type { PlanId };
export const PLAN_IDS: PlanId[] = ["starter", "growth", "studio", "enterprise"];

export type BillingPlan = {
  id: PlanId;
  name: string;
  audience: string;
  idealFor: string;
  features: string[];
  /** Monthly price in INR. */
  priceInr: number;
  /** Credits added on every successful monthly payment. */
  creditsPerMonth: number;
  recommended: boolean;
};

export type TopUpPack = { priceInr: number; credits: number };

/** One-time ₹99-style starter pack: paid, never free, and once per account. */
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
};

/**
 * Launch defaults — override with the env variables named below.
 * Per photo: Starter ≈ ₹20, Growth ≈ ₹16.7, Studio ≈ ₹15.4, Enterprise ≈ ₹13.3;
 * top-up ≈ ₹24.9; trial pack ₹99 for 3 (≈ ₹33).
 */
const DEFAULT_PLANS: Record<PlanId, { priceInr: number; credits: number }> = {
  starter: { priceInr: 499, credits: 25 },
  growth: { priceInr: 1499, credits: 90 },
  studio: { priceInr: 3999, credits: 260 },
  enterprise: { priceInr: 7999, credits: 600 },
};

/** Paid trial: a low-risk way to try GehnaFrame (there is no free trial). */
const TRIAL_DEFAULT = { priceInr: 99, credits: 3 };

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
 *   BILLING_ENTERPRISE_PRICE_INR / BILLING_ENTERPRISE_CREDITS
 *   BILLING_TOPUP_PRICE_INR   / BILLING_TOPUP_CREDITS
 *   BILLING_TRIAL_PRICE_INR   / BILLING_TRIAL_CREDITS  (BILLING_TRIAL_CREDITS=0 turns the trial pack off)
 *   BILLING_CREDITS_PER_IMAGE, BILLING_LOW_CREDIT_THRESHOLD
 * There are no free sign-up credits.
 */
export function loadBillingConfig(env: Env = process.env): BillingConfig {
  const plans = PLAN_IDS.map((id): BillingPlan => {
    const copy = PLAN_COPY.find((plan) => plan.id === id)!;
    const key = id.toUpperCase();
    return {
      id,
      name: copy.name,
      audience: copy.audience,
      idealFor: copy.idealFor,
      features: copy.features,
      // Razorpay's minimum charge is ₹1.
      priceInr: intEnv(env, `BILLING_${key}_PRICE_INR`, DEFAULT_PLANS[id].priceInr, 1),
      creditsPerMonth: intEnv(env, `BILLING_${key}_CREDITS`, DEFAULT_PLANS[id].credits, 1),
      recommended: !!copy.recommended,
    };
  });
  return {
    currency: "INR",
    plans,
    topUp: {
      priceInr: intEnv(env, "BILLING_TOPUP_PRICE_INR", 199, 1),
      credits: intEnv(env, "BILLING_TOPUP_CREDITS", 8, 1),
    },
    trial: (() => {
      const credits = intEnv(env, "BILLING_TRIAL_CREDITS", TRIAL_DEFAULT.credits, 0);
      return { priceInr: intEnv(env, "BILLING_TRIAL_PRICE_INR", TRIAL_DEFAULT.priceInr, 1), credits, enabled: credits > 0 };
    })(),
    creditsPerImage: intEnv(env, "BILLING_CREDITS_PER_IMAGE", 1, 1),
    lowCreditThreshold: intEnv(env, "BILLING_LOW_CREDIT_THRESHOLD", 3),
  };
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
