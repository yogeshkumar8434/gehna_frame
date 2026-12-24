/**
 * Free sign-up credits: the pure rules (no server imports, unit-tested).
 * The database side is in ./signup-credits.ts.
 */

/** Free credits can never exceed the balance (e.g. after an admin removed credits). */
export function clampFree(balance: number, freeBalance: number | null | undefined): number {
  return Math.max(0, Math.min(balance, freeBalance ?? 0));
}

/**
 * Split a debit of `cost` credits into its paid and free parts: paid credits
 * are always used first, so anyone who has bought credits gets clean photos;
 * free credits only cover what paid credits can't.
 */
export function splitDebit(balance: number, freeBalance: number, cost: number): { paid: number; free: number } {
  const free = clampFree(balance, freeBalance);
  const paid = Math.min(cost, Math.max(0, balance - free));
  return { paid, free: Math.min(cost - paid, free) };
}

/** Gmail ignores dots and treats googlemail.com as the same inbox. */
const DOTLESS_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/**
 * The key that makes the free grant "once per email address": lower-case,
 * trimmed, without a "+tag", and for Gmail without dots (so a+1@gmail.com and
 * a.b@googlemail.com can't each claim the grant again). Returns null for
 * something that isn't an email address.
 */
export function grantKeyForEmail(email: string): string | null {
  const value = email.trim().toLowerCase();
  const at = value.lastIndexOf("@");
  if (at <= 0 || at === value.length - 1) return null;
  let local = value.slice(0, at);
  let domain = value.slice(at + 1);
  local = local.split("+")[0];
  if (DOTLESS_DOMAINS.has(domain)) {
    local = local.replace(/\./g, "");
    domain = "gmail.com";
  }
  if (!local) return null;
  return `${local}@${domain}`;
}

export type GrantCandidate = { emailVerified: boolean; createdAt: Date | string };

/** Whether this account may receive the free sign-up credits at all (verified, new enough, grant switched on). */
export function eligibleForSignupCredits(user: GrantCandidate, config: { freeSignupCredits: number; freeSignupSince: Date }): boolean {
  if (config.freeSignupCredits <= 0 || !user.emailVerified) return false;
  const created = new Date(user.createdAt);
  return !Number.isNaN(created.getTime()) && created.getTime() >= config.freeSignupSince.getTime();
}

/** Ledger idempotency key of the grant (one per account). */
export const SIGNUP_GRANT_KEY = "signup-grant";
