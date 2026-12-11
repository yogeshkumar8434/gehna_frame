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
/** A failed lookup is remembered briefly, so a PostHog outage doesn't slow every page. */
const FAILURE_TTL_MS = 5_000;
const FLAG_KEYS = Object.keys(FEATURE_FLAGS) as FeatureFlagKey[];
type Values = Partial<Record<FeatureFlagKey, unknown>>;
const cache = new Map<string, { values: Promise<Values>; expires: number; settled: boolean }>();

/** Only flags PostHog actually returned; `{}` when the request failed or timed out. */
async function fetchFlags(distinctId: string): Promise<Partial<Record<FeatureFlagKey, unknown>>> {
  const ph = getPostHogServer();
  if (!ph) return {};
  try {
    const flags = await ph.evaluateFlags(distinctId, {
      flagKeys: FLAG_KEYS,
      personProperties: { app_environment: appEnvironment() },
    });
    // posthog-node does not throw on network errors or timeouts: it returns an
    // evaluation without keys. Only flags that exist in PostHog are listed.
    const returned = new Set(flags.keys);
    return Object.fromEntries(FLAG_KEYS.filter((key) => returned.has(key)).map((key) => [key, flags.getFlag(key, { sendFeatureFlagEvents: false })]));
  } catch {
    return {};
  }
}

/** Start a lookup and cache it: 30 s when PostHog answered, 5 s when it failed. */
function startLookup(distinctId: string): Promise<Values> {
  if (cache.size > 5_000) cache.clear();
  const entry = { values: fetchFlags(distinctId), expires: Date.now() + TTL_MS, settled: false };
  cache.set(distinctId, entry);
  void entry.values.then((v) => {
    entry.settled = true;
    if (Object.keys(v).length === 0) entry.expires = Date.now() + FAILURE_TTL_MS;
  });
  return entry.values;
}

export async function getServerFlag<K extends FeatureFlagKey>(key: K, distinctId = "gehnaframe-server"): Promise<FlagValue<K>> {
  if (!getPostHogServer()) return FEATURE_FLAGS[key].default as FlagValue<K>;

  const hit = cache.get(distinctId);
  let values: Values;
  if (hit && hit.expires > Date.now()) {
    const joinedInFlight = !hit.settled;
    values = await hit.values;
    // We joined a request someone else started, and it came back empty. It may
    // have belonged to a render Next.js discarded (its fetch never completes),
    // so look up once more ourselves rather than silently using the defaults.
    if (joinedInFlight && Object.keys(values).length === 0) values = await startLookup(distinctId);
  } else {
    values = await startLookup(distinctId);
  }
  return coerceFlag(key, values[key]);
}
