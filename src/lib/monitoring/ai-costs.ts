/**
 * Estimated AI cost per generated photo, for analytics only.
 *
 * These are ESTIMATES from a price table you configure; they are not invoices.
 * The real amount is whatever Google bills (see the Google Cloud billing
 * console). Model prices change, so they live in an env variable rather than
 * in code:
 *
 *   AI_IMAGE_COST_USD='{"gemini-3.1-flash-image": 0.101, "gemini-nano-banana-2.1": 0.12}'
 *
 * Values are US dollars per generated image at the configured resolution,
 * including the analysis/planning calls if you want an all-in figure. A model
 * that is not listed reports no estimate (null) rather than a guess.
 */
type Env = Record<string, string | undefined>;

let cache: { raw: string | undefined; table: Record<string, number> } | undefined;

export function imageCostTable(env: Env = process.env): Record<string, number> {
  const raw = env.AI_IMAGE_COST_USD;
  if (cache && cache.raw === raw) return cache.table;
  const table: Record<string, number> = {};
  if (raw?.trim()) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [model, value] of Object.entries(parsed)) {
          if (typeof value === "number" && Number.isFinite(value) && value >= 0) table[model] = value;
        }
      }
    } catch {
      // A malformed table only disables the estimate; it never breaks generation.
    }
  }
  cache = { raw, table };
  return table;
}

/** Estimated US-dollar cost of one image from `model`, or null when no price is configured. */
export function estimateImageCostUsd(model: string, env: Env = process.env): number | null {
  const cost = imageCostTable(env)[model];
  return cost === undefined ? null : Math.round(cost * 10_000) / 10_000;
}
