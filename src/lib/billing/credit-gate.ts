import "server-only";
import { ObjectId } from "mongodb";
import { after } from "next/server";
import type { CreditGate } from "@/app/api/generate/handler";
import { site } from "@/content/site";
import { sendEmail, actionEmail } from "@/lib/auth/email";
import { serverEnv } from "@/lib/env";
import { users } from "@/lib/db/users";
import { crossedLowThreshold, loadBillingConfig } from "./config";
import { chargeForGeneration, claimLowCreditReminder, getBalance, InsufficientCreditsError, refundGeneration } from "./credits";
import { logger } from "@/lib/logger";

/** Email the user (at most once a day) when a photo takes them to the low-credit threshold. */
function remindLowCredits(userId: string, balance: number) {
  after(async () => {
    try {
      if (!(await claimLowCreditReminder(userId))) return;
      const user = await users().findOne({ _id: new ObjectId(userId) }, { projection: { email: 1 } });
      if (!user?.email) return;
      const base = serverEnv().BETTER_AUTH_URL ?? site.url;
      await sendEmail(
        actionEmail({
          to: user.email,
          subject: balance === 0 ? "You're out of GehnaFrame credits" : `Only ${balance} GehnaFrame credit${balance === 1 ? "" : "s"} left`,
          intro:
            balance === 0
              ? "You've used all your image credits. Add credits to keep creating photoshoots."
              : `You have ${balance} image credit${balance === 1 ? "" : "s"} left. Top up now so your next photoshoot isn't interrupted.`,
          preheader: "Top up to keep your photoshoots going.",
          heading: balance === 0 ? "You're out of credits" : "Your credits are running low",
          action: "Add Credits",
          url: new URL("/billing", base).toString(),
          outro: "You're receiving this because your GehnaFrame credit balance is low.",
        }),
      );
    } catch (error) {
      logger.error("billing", "low-credit reminder failed", error);
    }
  });
}

/** Production credit gate for POST /api/generate (MongoDB ledger). */
export function creditGate(): CreditGate {
  return {
    get cost() {
      return loadBillingConfig().creditsPerImage;
    },
    balance: getBalance,
    async charge(userId, generationId) {
      try {
        const result = await chargeForGeneration(userId, generationId);
        const { lowCreditThreshold } = loadBillingConfig();
        if (result.applied && crossedLowThreshold(result.before, result.balance, lowCreditThreshold)) {
          remindLowCredits(userId, result.balance);
        }
        return { ok: true, balance: result.balance, free: result.free < 0, freeBalance: result.freeBalance };
      } catch (error) {
        if (error instanceof InsufficientCreditsError) return { ok: false, balance: error.balance };
        throw error;
      }
    },
    async refund(userId, generationId) {
      return (await refundGeneration(userId, generationId))?.balance ?? null;
    },
  };
}
