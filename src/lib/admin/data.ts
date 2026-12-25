import "server-only";
import { randomUUID } from "node:crypto";
import { ObjectId, type Collection } from "mongodb";
import { auth } from "@/lib/auth/auth";
import { applyCredits } from "@/lib/billing/credits";
import { contactMessages, creditAccounts, creditLedger, generations, payments, photoFeedback, subscriptions, type SubscriptionDoc } from "@/lib/db/collections";
import { cancelMySubscription, recoverPayments } from "@/lib/billing/service";
import { invoices } from "@/lib/billing/invoices";
import { db } from "@/lib/db/mongodb";
import { users, type UserDoc } from "@/lib/db/users";
import { adminEmails } from "@/lib/env";

/* ------------------------------------------------------------ Audit log */

export interface AdminAuditDoc {
  _id: ObjectId;
  actorId: ObjectId;
  actorEmail: string;
  action: "block" | "unblock" | "adjust_credits" | "verify_email" | "sign_out" | "cancel_subscription" | "message_status" | "recover_payments" | "feedback_status" | "view_photo";
  /** The affected user (null for actions on other records, e.g. a contact message). */
  targetUserId: ObjectId | null;
  /** Other affected record, e.g. a contact message id. */
  targetId?: string | null;
  details: Record<string, unknown>;
  createdAt: Date;
}

export const adminAudit = (): Collection<AdminAuditDoc> => db.collection<AdminAuditDoc>("admin_audit");

async function audit(actor: { id: string; email: string }, action: AdminAuditDoc["action"], targetUserId: string | null, details: Record<string, unknown>, targetId?: string) {
  await adminAudit().insertOne({
    _id: new ObjectId(),
    actorId: new ObjectId(actor.id),
    actorEmail: actor.email,
    action,
    targetUserId: targetUserId ? new ObjectId(targetUserId) : null,
    targetId: targetId ?? null,
    details,
    createdAt: new Date(),
  });
}

/** An admin opened a customer's full-size photo. */
export async function recordPhotoView(actor: { id: string; email: string }, userId: string, generationId: string, image: "generated" | "original") {
  await audit(actor, "view_photo", userId, { image, photo: generationId }, generationId);
}

/* ------------------------------------------------------------ Overview */

export type AdminStats = {
  users: number;
  newUsers7d: number;
  newUsersToday: number;
  blocked: number;
  unverified: number;
  generations24h: number;
  generationsTotal: number;
  failedGenerations24h: number;
  activePlans: number;
  paidCredits30d: number;
  revenueTodayPaise: number;
  revenue30dPaise: number;
  revenueTotalPaise: number;
  paidInvoices30d: number;
  pendingPayments24h: number;
  newMessages: number;
};

function startOfTodayIst(): Date {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 5.5 * 3600_000);
}

export async function adminStats(): Promise<AdminStats> {
  const day = new Date(Date.now() - 24 * 3600 * 1000);
  const week = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const month = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const today = startOfTodayIst();
  const revenue = (since?: Date) =>
    invoices()
      .aggregate<{ total: number; count: number }>([
        ...(since ? [{ $match: { paidAt: { $gte: since } } }] : []),
        { $group: { _id: null, total: { $sum: "$amountPaise" }, count: { $sum: 1 } } },
      ])
      .toArray()
      .then((r) => r[0] ?? { total: 0, count: 0 });
  const [usersCount, newUsers7d, newUsersToday, blocked, unverified, generations24h, generationsTotal, failed24h, activePlans, paid, revToday, rev30, revAll, pending, newMessages] =
    await Promise.all([
      users().estimatedDocumentCount(),
      users().countDocuments({ createdAt: { $gte: week } }),
      users().countDocuments({ createdAt: { $gte: today } }),
      users().countDocuments({ banned: true }),
      users().countDocuments({ emailVerified: false }),
      generations().countDocuments({ createdAt: { $gte: day } }),
      generations().estimatedDocumentCount(),
      generations().countDocuments({ createdAt: { $gte: day }, status: "failed" }),
      subscriptions().countDocuments({ status: { $in: ["active", "authenticated", "pending"] } }),
      creditLedger()
        .aggregate<{ total: number }>([
          { $match: { reason: { $in: ["purchase", "subscription"] }, createdAt: { $gte: month } } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
      revenue(today),
      revenue(month),
      revenue(),
      payments().countDocuments({ status: "created", createdAt: { $gte: day } }),
      contactMessages().countDocuments({ status: { $ne: "handled" } }),
    ]);
  return {
    users: usersCount,
    newUsers7d,
    newUsersToday,
    blocked,
    unverified,
    generations24h,
    generationsTotal,
    failedGenerations24h: failed24h,
    activePlans,
    paidCredits30d: paid[0]?.total ?? 0,
    revenueTodayPaise: revToday.total,
    revenue30dPaise: rev30.total,
    revenueTotalPaise: revAll.total,
    paidInvoices30d: rev30.count,
    pendingPayments24h: pending,
    newMessages,
  };
}

/* --------------------------------------------------------------- Users */

export type AdminUserRow = {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  createdAt: Date;
  blocked: boolean;
  isAdmin: boolean;
  balance: number;
  generations: number;
  plan: string | null;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const ADMIN_PAGE_SIZE = 25;

export type UserFilter = "all" | "blocked" | "unverified" | "admins";

export async function listUsersForAdmin(options: { query?: string; filter?: UserFilter; page?: number }) {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const q = options.query?.trim().slice(0, 100);
  const filter: Record<string, unknown> = {};
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ email: pattern }, { name: pattern }, ...(ObjectId.isValid(q) ? [{ _id: new ObjectId(q) }] : [])];
  }
  if (options.filter === "blocked") filter.banned = true;
  if (options.filter === "unverified") filter.emailVerified = false;
  if (options.filter === "admins") filter.email = { $in: [...adminEmails()].map((e) => new RegExp(`^${escapeRegex(e)}$`, "i")) };

  const [docs, total] = await Promise.all([
    users()
      .find(filter, { projection: { email: 1, name: 1, emailVerified: 1, createdAt: 1, banned: 1 } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * ADMIN_PAGE_SIZE)
      .limit(ADMIN_PAGE_SIZE)
      .toArray(),
    users().countDocuments(filter),
  ]);
  const ids = docs.map((doc) => doc._id);
  const [accounts, counts, subs] = await Promise.all([
    creditAccounts().find({ userId: { $in: ids } }, { projection: { userId: 1, balance: 1 } }).toArray(),
    generations()
      .aggregate<{ _id: ObjectId; count: number }>([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }])
      .toArray(),
    subscriptions()
      .find({ userId: { $in: ids }, status: { $in: ["active", "authenticated", "pending", "halted", "paused"] } }, { projection: { userId: 1, planId: 1 } })
      .toArray(),
  ]);
  const admins = adminEmails();
  const balanceOf = new Map(accounts.map((a) => [a.userId.toHexString(), a.balance]));
  const countOf = new Map(counts.map((c) => [c._id.toHexString(), c.count]));
  const planOf = new Map(subs.map((s) => [s.userId.toHexString(), s.planId]));

  const rows: AdminUserRow[] = docs.map((doc) => {
    const id = doc._id.toHexString();
    return {
      id,
      email: doc.email,
      name: doc.name,
      emailVerified: doc.emailVerified,
      createdAt: doc.createdAt,
      blocked: !!doc.banned,
      isAdmin: admins.has(doc.email.toLowerCase()),
      balance: balanceOf.get(id) ?? 0,
      generations: countOf.get(id) ?? 0,
      plan: planOf.get(id) ?? null,
    };
  });
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export type AdminUserDetail = {
  user: UserDoc;
  isAdmin: boolean;
  balance: number;
  subscription: SubscriptionDoc | null;
  counts: { photos: number; failedPhotos: number; payments: number; invoices: number; spentPaise: number; messages: number };
};

export async function getUserForAdmin(id: string): Promise<AdminUserDetail | null> {
  if (!ObjectId.isValid(id)) return null;
  const _id = new ObjectId(id);
  const user = await users().findOne({ _id });
  if (!user) return null;
  const [account, subscription, photos, failedPhotos, paymentCount, invoiceTotals, messages] = await Promise.all([
    creditAccounts().findOne({ userId: _id }),
    subscriptions().findOne({ userId: _id }, { sort: { createdAt: -1 } }),
    generations().countDocuments({ userId: _id }),
    generations().countDocuments({ userId: _id, status: "failed" }),
    payments().countDocuments({ userId: _id }),
    invoices()
      .aggregate<{ total: number; count: number }>([{ $match: { userId: _id } }, { $group: { _id: null, total: { $sum: "$amountPaise" }, count: { $sum: 1 } } }])
      .toArray(),
    contactMessages().countDocuments({ email: user.email }),
  ]);
  return {
    user,
    isAdmin: adminEmails().has(user.email.toLowerCase()),
    balance: account?.balance ?? 0,
    subscription,
    counts: {
      photos,
      failedPhotos,
      payments: paymentCount,
      invoices: invoiceTotals[0]?.count ?? 0,
      spentPaise: invoiceTotals[0]?.total ?? 0,
      messages,
    },
  };
}

/* ------------------------------------------------------------- Actions */

export class AdminActionError extends Error {}

type Actor = { id: string; email: string };

async function assertTargetable(actor: Actor, userId: string): Promise<UserDoc> {
  if (!ObjectId.isValid(userId)) throw new AdminActionError("User not found.");
  const target = await users().findOne({ _id: new ObjectId(userId) });
  if (!target) throw new AdminActionError("User not found.");
  if (target._id.toHexString() === actor.id) throw new AdminActionError("You can't block your own account.");
  if (adminEmails().has(target.email.toLowerCase())) throw new AdminActionError("Admins can't be blocked. Remove them from ADMIN_EMAILS first.");
  return target;
}

/** Block a user: refuses new sign-ins (admin plugin) and signs them out everywhere now. */
export async function blockUser(actor: Actor, userId: string, reason: string) {
  await assertTargetable(actor, userId);
  const banReason = reason.trim().slice(0, 300) || "Blocked by an administrator";
  const ctx = await auth.$context;
  await ctx.internalAdapter.updateUser(userId, { banned: true, banReason, banExpires: null });
  await ctx.internalAdapter.deleteUserSessions(userId);
  await audit(actor, "block", userId, { reason: banReason });
}

export async function unblockUser(actor: Actor, userId: string) {
  if (!ObjectId.isValid(userId)) throw new AdminActionError("User not found.");
  const ctx = await auth.$context;
  await ctx.internalAdapter.updateUser(userId, { banned: false, banReason: null, banExpires: null });
  await audit(actor, "unblock", userId, {});
}

/**
 * Add (positive) or remove (negative) credits. `requestId` makes a double
 * submit harmless; removals never take the balance below zero.
 */
export async function adjustUserCredits(actor: Actor, userId: string, amount: number, note: string, requestId?: string) {
  if (!ObjectId.isValid(userId) || !(await users().countDocuments({ _id: new ObjectId(userId) }, { limit: 1 }))) {
    throw new AdminActionError("User not found.");
  }
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100_000) {
    throw new AdminActionError("Enter a whole number of credits (not 0).");
  }
  const cleanNote = note.trim().slice(0, 200) || (amount > 0 ? "Added by support" : "Removed by support");
  const result = await applyCredits({
    userId,
    amount,
    reason: "adjustment",
    idempotencyKey: `admin:${requestId && /^[\w-]{8,64}$/.test(requestId) ? requestId : randomUUID()}`,
    note: cleanNote,
    actorId: actor.id,
  });
  if (result.applied) await audit(actor, "adjust_credits", userId, { amount, note: cleanNote, balanceAfter: result.balance });
  return result;
}

/** Mark an email address as verified (e.g. the customer confirmed it by replying to support). */
export async function verifyUserEmail(actor: Actor, userId: string) {
  if (!ObjectId.isValid(userId)) throw new AdminActionError("User not found.");
  const target = await users().findOne({ _id: new ObjectId(userId) }, { projection: { emailVerified: 1 } });
  if (!target) throw new AdminActionError("User not found.");
  if (target.emailVerified) throw new AdminActionError("This email is already verified.");
  const ctx = await auth.$context;
  await ctx.internalAdapter.updateUser(userId, { emailVerified: true });
  await audit(actor, "verify_email", userId, {});
}

/** End every session of a user (e.g. a shared password). They can sign in again. */
export async function signOutUserEverywhere(actor: Actor, userId: string) {
  if (!ObjectId.isValid(userId) || !(await users().countDocuments({ _id: new ObjectId(userId) }, { limit: 1 }))) throw new AdminActionError("User not found.");
  if (userId === actor.id) throw new AdminActionError("Use the account page to sign yourself out.");
  const ctx = await auth.$context;
  await ctx.internalAdapter.deleteUserSessions(userId);
  await audit(actor, "sign_out", userId, {});
}

/** Stop a customer's plan from renewing (at the end of the paid month, like the customer's own Cancel button). */
export async function cancelUserSubscription(actor: Actor, userId: string) {
  if (!ObjectId.isValid(userId)) throw new AdminActionError("User not found.");
  try {
    await cancelMySubscription(userId);
  } catch (error) {
    if (error instanceof Error && error.name === "BillingError") throw new AdminActionError(error.message);
    throw error;
  }
  await audit(actor, "cancel_subscription", userId, {});
}

/** Mark a contact message handled (or back to new), with an optional internal note. */
export async function setMessageStatus(actor: Actor, messageId: string, status: "new" | "handled", note: string) {
  if (!ObjectId.isValid(messageId)) throw new AdminActionError("Message not found.");
  const cleanNote = note.trim().slice(0, 500);
  const result = await contactMessages().updateOne(
    { _id: new ObjectId(messageId) },
    {
      $set: {
        status,
        handledAt: status === "handled" ? new Date() : null,
        handledBy: status === "handled" ? actor.email : null,
        ...(cleanNote ? { adminNote: cleanNote } : {}),
      },
    },
  );
  if (result.matchedCount === 0) throw new AdminActionError("Message not found.");
  const target = await contactMessages().findOne({ _id: new ObjectId(messageId) }, { projection: { email: 1 } });
  const user = target ? await users().findOne({ email: target.email }, { projection: { _id: 1 } }) : null;
  await audit(actor, "message_status", user?._id.toHexString() ?? null, { status, ...(cleanNote ? { note: cleanNote } : {}) }, messageId);
}

/** Mark a photo feedback message reviewed (or back to new). */
export async function setFeedbackStatus(actor: Actor, feedbackId: string, status: "new" | "reviewed") {
  if (!ObjectId.isValid(feedbackId)) throw new AdminActionError("Feedback not found.");
  const target = await photoFeedback().findOneAndUpdate(
    { _id: new ObjectId(feedbackId) },
    { $set: { status, reviewedAt: status === "reviewed" ? new Date() : null, reviewedBy: status === "reviewed" ? actor.email : null } },
    { projection: { userId: 1 } },
  );
  if (!target) throw new AdminActionError("Feedback not found.");
  await audit(actor, "feedback_status", target.userId.toHexString(), { status }, feedbackId);
}

/** Ask Razorpay about this customer's unconfirmed payments (last 30 days) and add any credits they paid for. */
export async function recoverUserPayments(actor: Actor, userId: string): Promise<number> {
  if (!ObjectId.isValid(userId)) throw new AdminActionError("User not found.");
  const { credited } = await recoverPayments(userId);
  await audit(actor, "recover_payments", userId, { credited });
  return credited;
}
