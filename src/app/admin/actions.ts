"use server";

import { refresh } from "next/cache";
import { AdminActionError, adjustUserCredits, blockUser, unblockUser } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { InsufficientCreditsError } from "@/lib/billing/credits";

export type ActionState = { ok: boolean; message: string } | null;

function failure(error: unknown, context: string): ActionState {
  if (error instanceof AdminActionError) return { ok: false, message: error.message };
  if (error instanceof InsufficientCreditsError) {
    return { ok: false, message: `They only have ${error.balance} credits — you can't remove more than that.` };
  }
  console.error(`[admin] ${context}:`, error instanceof Error ? error.message : error);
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
