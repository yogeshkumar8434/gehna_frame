/**
 * Credit pack ids. Packs are one-time purchases: one payment, no
 * subscription, credits never expire. (The ids are the same as the old
 * monthly plans, so existing subscriptions and records still resolve.)
 *
 * Names, descriptions, features and badges (English and Hindi) live in
 * src/i18n/messages/pricing.ts. Prices and credits come from
 * src/lib/billing/config.ts (overridable with BILLING_* env variables).
 *
 * Only list things the product actually does today.
 */
export type PlanId = "starter" | "growth" | "studio";

/** Which pack card is highlighted ("Most Popular") when nothing else is. */
export const RECOMMENDED_PLAN: PlanId = "growth";
