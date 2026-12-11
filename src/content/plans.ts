/**
 * Plan names and marketing copy. Prices and credit allowances are NOT here:
 * they come from environment variables (src/lib/billing/config.ts), and the
 * pricing UI derives "photos per month", "per photo" and "save x%" from them.
 *
 * Only list things the product actually does today.
 */
export type PlanId = "starter" | "growth" | "studio" | "enterprise";

export type PlanCopy = {
  id: PlanId;
  name: string;
  audience: string;
  /** One line on who gets the most out of the plan. */
  idealFor: string;
  /** Confirmed inclusions only. */
  features: string[];
  recommended?: boolean;
};

export const PLAN_COPY: PlanCopy[] = [
  {
    id: "starter",
    name: "Starter",
    audience: "For independent sellers and Instagram shops upgrading their first photos.",
    idealFor: "Refresh your best sellers every month.",
    features: ["All six photography styles", "Compare with your original before downloading", "Unused credits roll over"],
  },
  {
    id: "growth",
    name: "Growth",
    audience: "For online stores adding new designs every week.",
    idealFor: "Shoot every new arrival in more than one style.",
    features: ["Everything in Starter", "Room for regular catalogue updates", "Unused credits roll over"],
    recommended: true,
  },
  {
    id: "studio",
    name: "Brand / Studio",
    audience: "For jewellery brands with large catalogues and campaign calendars.",
    idealFor: "Collection launches and festive campaigns.",
    features: ["Everything in Growth", "Room for festive collection launches", "Unused credits roll over"],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    audience: "For wholesalers, manufacturers and multi-store brands photographing hundreds of designs.",
    idealFor: "Your whole catalogue, every month.",
    features: ["Everything in Brand / Studio", "Lowest price per photo", "Room for your whole catalogue", "Unused credits roll over"],
  },
];

/** Included in every plan (shown once under the plan cards). */
export const PLAN_INCLUSIONS: string[] = [
  "All six photography styles",
  "Jewellery-aware AI that plans every shot",
  "Credit returned automatically if a photo fails",
  "Unused credits roll over",
  "Secure checkout with Razorpay",
];
