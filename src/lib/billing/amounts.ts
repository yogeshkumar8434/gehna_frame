/** Pure payment-amount checks (unit-tested; no server imports). */

/**
 * A Razorpay payment is for the amount we priced, in INR. Missing fields are
 * not treated as a mismatch. Orders must match exactly (we set the order
 * amount). Subscription charges only need to cover the agreed amount, so a
 * customer who paid is never left without credits; a lower charge is held
 * back and logged as an error (alerting the admins) for manual review.
 */
export function amountMatches(
  remote: { amount?: number; currency?: string },
  expectedPaise: number,
  mode: "exact" | "at_least" = "exact",
): boolean {
  const currencyOk = remote.currency === undefined || remote.currency === "INR";
  if (remote.amount === undefined) return currencyOk;
  return currencyOk && (mode === "exact" ? remote.amount === expectedPaise : remote.amount >= expectedPaise);
}
