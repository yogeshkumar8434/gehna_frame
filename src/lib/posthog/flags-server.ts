import { appEnvironment } from "./config";
import { coerceFlag, FEATURE_FLAGS, type FeatureFlagKey, type FlagValue } from "./flags";
import { getPostHogServer } from "./server";

/**
 * Evaluate feature flags on the server, for a user (or globally).
 *
 * All of the app's flags are fetched together in ONE `/flags` request per
 * distinct id and cached for 30 s (concurrent callers share the request), so
 * e.g. the sign-in page's three kill switches cost a single request. Any
 * failure or timeout (1.5 s) returns each flag's safe default.
 *
 * Target environments in PostHog with the person property `app_environment`.
 */
const TTL_MS = 30_000;
const FLAG_KEYS = Object.keys(FEATURE_FLAGS) as FeatureFlagKey[];
const cache = new Map<string, { values: Promise<Partial<Record<FeatureFlagKey, unknown>>>; expires: number }>();

async function fetchFlags(distinctId: string): Promise<Partial<Record<FeatureFlagKey, unknown>>> {
  const ph = getPostHogServer();
  if (!ph) return {};
  try {
    const flags = await ph.evaluateFlags(distinctId, {
      flagKeys: FLAG_KEYS,
      personProperties: { app_environment: appEnvironment() },
    });
    return Object.fromEntries(FLAG_KEYS.map((key) => [key, flags.getFlag(key, { sendFeatureFlagEvents: false })]));
  } catch {
    return {};
  }
}

export async function getServerFlag<K extends FeatureFlagKey>(key: K, distinctId = "gehnaframe-server"): Promise<FlagValue<K>> {
  if (!getPostHogServer()) return FEATURE_FLAGS[key].default as FlagValue<K>;

  let entry = cache.get(distinctId);
  if (!entry || entry.expires <= Date.now()) {
    if (cache.size > 5_000) cache.clear();
    entry = { values: fetchFlags(distinctId), expires: Date.now() + TTL_MS };
    cache.set(distinctId, entry);
  }
  return coerceFlag(key, (await entry.values)[key]);
}
