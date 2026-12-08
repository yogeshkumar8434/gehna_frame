/**
 * Plan names and marketing copy. Prices and credit allowances are NOT here:
 * they come from environment variables (src/lib/billing/config.ts).
 */
export type PlanId = "starter" | "growth" | "studio";

export type PlanCopy = {
  id: PlanId;
  name: string;
  audience: string;
  /** Confirmed inclusions only. */
  features: string[];
  recommended?: boolean;
};

export const PLAN_COPY: PlanCopy[] = [
  {
    id: "starter",
    name: "Starter",
    audience: "For independent sellers presenting their first collections.",
    features: ["All six photography styles", "Unused credits roll over", "Cancel anytime"],
  },
  {
    id: "growth",
    name: "Growth",
    audience: "For online stores refreshing product imagery regularly.",
    features: ["All six photography styles", "Unused credits roll over", "Cancel anytime"],
    recommended: true,
  },
  {
    id: "studio",
    name: "Brand / Studio",
    audience: "For jewellery brands with larger catalogues and campaigns.",
    features: ["All six photography styles", "Unused credits roll over", "Cancel anytime"],
  },
];
