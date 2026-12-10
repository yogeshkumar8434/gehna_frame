import type { SubscriptionStatus } from "@/lib/db/collections";

/**
 * A member is "premium" while their monthly plan is paid up: the first payment
 * was authorised or the plan is active (including when renewal has been stopped
 * but the paid month hasn't ended). Payment problems (pending/halted) and
 * paused plans don't show the badge.
 */
export function isPremiumStatus(status: SubscriptionStatus | string | null | undefined): boolean {
  return status === "active" || status === "authenticated";
}
