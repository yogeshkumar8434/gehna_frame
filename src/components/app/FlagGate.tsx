"use client";

import type { ReactNode } from "react";
import type { FeatureFlagKey } from "@/lib/posthog/flags";
import { useFeatureFlag } from "@/lib/posthog/use-feature-flag";

type BooleanFlag = { [K in FeatureFlagKey]: ReturnType<typeof useFeatureFlag<K>> extends boolean ? K : never }[FeatureFlagKey];

/**
 * Show `children` only while a boolean PostHog flag is on. Renders nothing
 * until flags have loaded (flags default to off), so a hidden block never
 * flashes. Display only: anything that matters is enforced on the server.
 */
export function FlagGate({ flag, children }: { flag: BooleanFlag; children: ReactNode }) {
  return useFeatureFlag(flag) ? <>{children}</> : null;
}
