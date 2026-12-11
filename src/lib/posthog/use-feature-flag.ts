"use client";

import { useEffect, useState } from "react";
import { withPostHog } from "./browser";
import { coerceFlag, FEATURE_FLAGS, type FeatureFlagKey, type FlagValue } from "./flags";

/**
 * Read a feature flag (or experiment variant) in a Client Component.
 * Renders with the flag's safe default first, then updates once PostHog has
 * loaded (in the background) and fetched flags. Reading a flag records
 * exposure for experiments.
 *
 * For UI only — anything that must be enforced belongs on the server
 * (getServerFlag in src/lib/posthog/flags-server.ts).
 */
export function useFeatureFlag<K extends FeatureFlagKey>(key: K): FlagValue<K> {
  const [value, setValue] = useState<FlagValue<K>>(FEATURE_FLAGS[key].default as FlagValue<K>);
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    withPostHog((ph) => {
      if (!active) return;
      unsubscribe = ph.onFeatureFlags(() => {
        if (active) setValue(coerceFlag(key, ph.getFeatureFlag(key)));
      });
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [key]);
  return value;
}
