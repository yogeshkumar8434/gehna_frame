"use server";

import { refresh } from "next/cache";
import {
  AdminActionError,
  adjustUserCredits,
  blockUser,
  cancelUserSubscription,
  recoverUserPayments,
  setFeedbackStatus,
  setMessageStatus,
  signOutUserEverywhere,
  unblockUser,
  verifyUserEmail,
} from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { InsufficientCreditsError } from "@/lib/billing/credits";
import { logger } from "@/lib/logger";

export type ActionState = { ok: boolean; message: string } | null;

function failure(error: unknown, context: string): ActionState {
  if (error instanceof AdminActionError) return { ok: false, message: error.message };
  if (error instanceof InsufficientCreditsError) {
    return { ok: false, message: `They only have ${error.balance} credits, so you can't remove more than that.` };
  }
  logger.error("admin", context, error);
  return { ok: false, message: "That didn't work. Please try again." };
}

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export async function blockUserAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    await blockUser(admin, text(form, "userId"), text(form, "reason"));
    refresh();
    return { ok: true, message: "User blocked and signed out." };
  } catch (error) {
    return failure(error, "block");
  }
}

export async function unblockUserAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    await unblockUser(admin, text(form, "userId"));
    refresh();
    return { ok: true, message: "User unblocked. They can sign in again." };
  } catch (error) {
    return failure(error, "unblock");
  }
}

export async function adjustCreditsAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const direction = text(form, "direction") === "remove" ? -1 : 1;
  const amount = Number(text(form, "amount"));
  try {
    const result = await adjustUserCredits(admin, text(form, "userId"), direction * amount, text(form, "note"), text(form, "requestId"));
    refresh();
    return { ok: true, message: `Done. New balance: ${result.balance} credits.` };
  } catch (error) {
    return failure(error, "adjust credits");
  }
}

/** Small helper for one-click admin actions: guard, run, refresh, friendly result. */
async function run(context: string, success: string, fn: (admin: { id: string; email: string }) => Promise<unknown>): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    await fn(admin);
    refresh();
    return { ok: true, message: success };
  } catch (error) {
    return failure(error, context);
  }
}

export async function verifyEmailAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run("verify email", "Email marked as verified.", (admin) => verifyUserEmail(admin, text(form, "userId")));
}

export async function signOutEverywhereAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run("sign out", "Signed out of every device.", (admin) => signOutUserEverywhere(admin, text(form, "userId")));
}

export async function cancelPlanAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run("cancel plan", "Plan cancelled. It stops renewing at the end of the paid month.", (admin) => cancelUserSubscription(admin, text(form, "userId")));
}

export async function messageStatusAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const status = text(form, "status") === "new" ? "new" : "handled";
  return run("message status", status === "handled" ? "Marked as handled." : "Moved back to new.", (admin) =>
    setMessageStatus(admin, text(form, "messageId"), status, text(form, "note")),
  );
}

export async function feedbackStatusAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const status = text(form, "status") === "new" ? "new" : "reviewed";
  return run("feedback status", status === "reviewed" ? "Marked as reviewed." : "Moved back to new.", (admin) =>
    setFeedbackStatus(admin, text(form, "feedbackId"), status),
  );
}

export async function recoverPaymentsAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    const credited = await recoverUserPayments(admin, text(form, "userId"));
    refresh();
    return { ok: true, message: credited > 0 ? `Found ${credited} missed payment${credited === 1 ? "" : "s"} and added the credits.` : "Checked with Razorpay: nothing missing." };
  } catch (error) {
    return failure(error, "recover payments");
  }
}
