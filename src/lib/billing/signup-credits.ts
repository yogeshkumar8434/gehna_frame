import "server-only";
import { MongoServerError, ObjectId } from "mongodb";
import { creditLedger, ensureIndexes, freeCreditGrants } from "@/lib/db/collections";
import { logger } from "@/lib/logger";
import { captureServerEvent } from "@/lib/posthog/server";
import { loadBillingConfig } from "./config";
import { applyCredits } from "./credits";
import { eligibleForSignupCredits, grantKeyForEmail, SIGNUP_GRANT_KEY } from "./free-credits";

/**
 * Free sign-up credits: every new account gets `freeSignupCredits` (default 0 = off)
 * once its email is verified. Photos made with them carry a GehnaFrame
 * watermark (paid credits are always spent first, see splitDebit()).
 *
 * Once per verified email address, ever: a claim keyed by the normalised
 * address is stored in `free_credit_grants` before the credits are added, so a
 * deleted-and-recreated account (or a Gmail dot/"+tag" variant) gets nothing.
 *
 * Called from the Better Auth hooks (Google sign-up, email verification) and,
 * as a safety net, from the signed-in layout. Safe to call any number of times.
 */
export type SignupGrantUser = { id: string; email: string; emailVerified: boolean; createdAt: Date | string };

export type SignupGrantOutcome = "granted" | "already_granted" | "ineligible" | "email_already_used";

const isDuplicateKey = (error: unknown) => error instanceof MongoServerError && error.code === 11000;

export async function grantSignupCredits(user: SignupGrantUser, source: "verification" | "google" | "app"): Promise<SignupGrantOutcome> {
  const config = loadBillingConfig();
  if (!eligibleForSignupCredits(user, config)) return "ineligible";
  const key = grantKeyForEmail(user.email);
  if (!key || !ObjectId.isValid(user.id)) return "ineligible";
  await ensureIndexes();
  const userId = new ObjectId(user.id);

  // Cheap path (every page load hits this): already granted to this account.
  if (await creditLedger().findOne({ userId, idempotencyKey: SIGNUP_GRANT_KEY }, { projection: { _id: 1 } })) {
    return "already_granted";
  }

  // Claim the email address. A claim by another account means this email already had its free credits.
  try {
    await freeCreditGrants().insertOne({ _id: key, userId, credits: config.freeSignupCredits, createdAt: new Date() });
  } catch (error) {
    if (!isDuplicateKey(error)) throw error;
    const claim = await freeCreditGrants().findOne({ _id: key }, { projection: { userId: 1 } });
    if (!claim || !claim.userId.equals(userId)) return "email_already_used";
    // Our own claim from an earlier attempt whose credit step failed: finish it below.
  }

  const result = await applyCredits({
    userId: user.id,
    amount: config.freeSignupCredits,
    free: config.freeSignupCredits,
    reason: "grant",
    idempotencyKey: SIGNUP_GRANT_KEY,
    note: "Free welcome credits",
  });
  if (!result.applied) return "already_granted";
  captureServerEvent(user.id, "free_credits_granted", { credits: config.freeSignupCredits, source });
  return "granted";
}

/** Same, but never throws (a failure is logged and retried on the next page load). */
export async function grantSignupCreditsQuietly(
  user: SignupGrantUser,
  source: "verification" | "google" | "app" = "app",
): Promise<SignupGrantOutcome | null> {
  try {
    return await grantSignupCredits(user, source);
  } catch (error) {
    logger.error("billing", "free sign-up credits not granted", error);
    return null;
  }
}

/** For the dashboard / studio: how many free credits this account got and how many are left. */
export async function freeCreditsInfo(userId: string): Promise<{ granted: number } | null> {
  const grant = await creditLedger().findOne(
    { userId: new ObjectId(userId), idempotencyKey: SIGNUP_GRANT_KEY },
    { projection: { amount: 1 } },
  );
  return grant ? { granted: grant.amount } : null;
}
