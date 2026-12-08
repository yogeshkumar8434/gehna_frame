import "server-only";
import { randomUUID } from "node:crypto";
import { ObjectId, type Collection } from "mongodb";
import { auth } from "@/lib/auth/auth";
import { applyCredits } from "@/lib/billing/credits";
import { creditAccounts, creditLedger, generations, subscriptions, type CreditLedgerDoc, type SubscriptionDoc } from "@/lib/db/collections";
import { db } from "@/lib/db/mongodb";
import { users, type UserDoc } from "@/lib/db/users";
import { adminEmails } from "@/lib/env";

/* ------------------------------------------------------------ Audit log */

export interface AdminAuditDoc {
  _id: ObjectId;
  actorId: ObjectId;
  actorEmail: string;
  action: "block" | "unblock" | "adjust_credits";
  targetUserId: ObjectId;
  details: Record<string, unknown>;
  createdAt: Date;
}

const adminAudit = (): Collection<AdminAuditDoc> => db.collection<AdminAuditDoc>("admin_audit");

async function audit(actor: { id: string; email: string }, action: AdminAuditDoc["action"], targetUserId: string, details: Record<string, unknown>) {
  await adminAudit().insertOne({
    _id: new ObjectId(),
    actorId: new ObjectId(actor.id),
    actorEmail: actor.email,
    action,
    targetUserId: new ObjectId(targetUserId),
    details,
    createdAt: new Date(),
  });
}

/* ------------------------------------------------------------ Overview */

export type AdminStats = {
  users: number;
  newUsers7d: number;
  blocked: number;
  generations24h: number;
  generationsTotal: number;
  activePlans: number;
  paidCredits30d: number;
};

export async function adminStats(): Promise<AdminStats> {
  const day = new Date(Date.now() - 24 * 3600 * 1000);
  const week = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const month = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const [usersCount, newUsers7d, blocked, generations24h, generationsTotal, activePlans, paid] = await Promise.all([
    users().estimatedDocumentCount(),
    users().countDocuments({ createdAt: { $gte: week } }),
    users().countDocuments({ banned: true }),
    generations().countDocuments({ createdAt: { $gte: day } }),
    generations().estimatedDocumentCount(),
    subscriptions().countDocuments({ status: { $in: ["active", "authenticated", "pending"] } }),
    creditLedger()
      .aggregate<{ total: number }>([
        { $match: { reason: { $in: ["purchase", "subscription"] }, createdAt: { $gte: month } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ])
      .toArray(),
  ]);
  return { users: usersCount, newUsers7d, blocked, generations24h, generationsTotal, activePlans, paidCredits30d: paid[0]?.total ?? 0 };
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

export async function listUsersForAdmin(options: { query?: string; filter?: "all" | "blocked"; page?: number }) {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const q = options.query?.trim().slice(0, 100);
  const filter: Record<string, unknown> = {};
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ email: pattern }, { name: pattern }, ...(ObjectId.isValid(q) ? [{ _id: new ObjectId(q) }] : [])];
  }
  if (options.filter === "blocked") filter.banned = true;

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
  ledger: CreditLedgerDoc[];
  subscription: SubscriptionDoc | null;
  generations: { id: string; status: string; jewelleryType: string | null; style?: string; createdAt: Date; error: string | null }[];
  audit: AdminAuditDoc[];
};

export async function getUserForAdmin(id: string): Promise<AdminUserDetail | null> {
  if (!ObjectId.isValid(id)) return null;
  const _id = new ObjectId(id);
  const user = await users().findOne({ _id });
  if (!user) return null;
  const [account, ledger, subscription, runs, log] = await Promise.all([
    creditAccounts().findOne({ userId: _id }),
    creditLedger().find({ userId: _id }).sort({ createdAt: -1 }).limit(30).toArray(),
    subscriptions().findOne({ userId: _id }, { sort: { createdAt: -1 } }),
    generations().find({ userId: _id }).sort({ createdAt: -1 }).limit(20).toArray(),
    adminAudit().find({ targetUserId: _id }).sort({ createdAt: -1 }).limit(20).toArray(),
  ]);
  return {
    user,
    isAdmin: adminEmails().has(user.email.toLowerCase()),
    balance: account?.balance ?? 0,
    ledger,
    subscription,
    generations: runs.map((run) => ({
      id: run._id.toHexString(),
      status: run.status,
      jewelleryType: run.jewelleryType,
      style: run.input.style,
      createdAt: run.createdAt,
      error: run.error?.message ?? null,
    })),
    audit: log,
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
