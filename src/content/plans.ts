/**
 * Plan names and marketing copy. Prices and credit allowances are NOT here:
 * they come from environment variables (src/lib/billing/config.ts), and the
 * pricing UI derives "photos per month", "per photo" and "save x%" from them.
 *
 * Only list things the product actually does today.
 */
export type PlanId = "starter" | "growth" | "studio";

export type PlanCopy = {
  id: PlanId;
  name: string;
  audience: string;
  /** One line on who gets the most out of the plan. */
  idealFor: string;
  /** Confirmed inclusions only. "{resolution}" is replaced with the configured output size (e.g. 2K). */
  features: string[];
  /** Highlighted card ("Most Popular"). */
  recommended?: boolean;
  /** Small label on the card. */
  badge?: string;
};

export const PLAN_COPY: PlanCopy[] = [
  {
    id: "starter",
    name: "Starter",
    audience: "For independent sellers and Instagram shops upgrading their first photos.",
    idealFor: "Refresh your best sellers every month.",
    features: [
      "Native {resolution} jewellery photographs",
      "All six photography styles",
      "Full-resolution downloads, no watermark",
      "Unused credits roll over",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    audience: "For growing jewellery businesses adding new designs every week.",
    idealFor: "Shoot every new arrival, in more than one style.",
    features: ["Everything in Starter", "Lower price per photo", "Room for regular catalogue updates", "Unused credits roll over"],
    recommended: true,
    badge: "Most Popular",
  },
  {
    id: "studio",
    name: "Brand / Studio",
    audience: "For jewellery brands, manufacturers and studios with large catalogues.",
    idealFor: "Collection launches and festive campaigns.",
    features: ["Everything in Growth", "Best price per photo on any plan", "Unused credits roll over"],
    badge: "Best Value",
  },
];

/** One-time trial pack (first purchase only). */
export const TRIAL_FEATURES: string[] = [
  "Professional jewellery photographs",
  "Native {resolution} image generation",
  "All six photography styles",
  "Full-resolution downloads, no watermark",
  "One-time payment, no subscription",
];

/** One-time top-up pack. */
export const TOPUP_FEATURES: string[] = ["One-time payment", "Native {resolution} image generation", "Works alongside any plan", "Credits never expire"];

/** Included in every plan (shown once under the plan cards). */
export const PLAN_INCLUSIONS: string[] = [
  "Native {resolution} jewellery photographs",
  "All six photography styles",
  "Full-resolution downloads, no watermark",
  "Jewellery-aware AI that plans every shot",
  "Credit returned automatically if a photo fails",
  "Unused credits roll over",
  "Secure checkout with Razorpay",
];
