"use client";

import NextLink from "next/link";
import { useLocale } from "@/i18n/LocaleProvider";
import { commonText } from "@/i18n/messages/common";
import { Gem } from "lucide-react";
import type { AccountState } from "@/lib/auth/use-account";

type SignedIn = Extract<AccountState, { status: "signed-in" }>;

/** Round avatar: the Google photo when there is one, otherwise the first initial. */
export function Avatar({ account, size = "md", onDark = false }: { account: SignedIn; size?: "md" | "lg"; onDark?: boolean }) {
  const dims = size === "lg" ? "size-11 text-base" : "size-8 text-[0.8rem]";
  const ring = account.premium ? "ring-2 ring-champagne ring-offset-1 ring-offset-transparent" : "ring-1 ring-current/20";
  if (account.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatar, tiny, no optimisation needed
      <img data-private-media
        src={account.image}
        alt=""
        referrerPolicy="no-referrer"
        className={`${dims} ${ring} shrink-0 rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${dims} ${ring} flex shrink-0 items-center justify-center rounded-full font-medium uppercase ${
        onDark ? "bg-ivory/15 text-champagne" : "bg-obsidian text-champagne"
      }`}
    >
      {account.name.trim().charAt(0) || "G"}
    </span>
  );
}

/**
 * Small "Premium" mark shown to members with a paid plan. `iconOnly` shows
 * just the gem (header and tight spaces); screen readers still hear "Premium".
 */
export function PremiumBadge({
  planName,
  tone = "dark",
  iconOnly = false,
}: {
  planName?: string | null;
  tone?: "dark" | "light";
  iconOnly?: boolean;
}) {
  const colors = tone === "light" ? "border-champagne/60 text-champagne" : "border-champagne-deep/40 bg-champagne/10 text-champagne-deep";
  const t = commonText[useLocale()].premium;
  const label = planName ? t.memberWithPlan(planName) : t.member;
  if (iconOnly) {
    return (
      <span title={label} className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full border ${colors}`}>
        <Gem aria-hidden className="size-3.5" strokeWidth={1.75} />
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <span
      title={planName ? t.plan(planName) : t.member}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[0.625rem] font-semibold tracking-[0.14em] uppercase ${colors}`}
    >
      <Gem aria-hidden className="size-3" strokeWidth={1.75} />
      {t.badge}
    </span>
  );
}

/** Navbar account link for a signed-in user: avatar, first name and premium mark. */
export function AccountChip({ account, solid }: { account: SignedIn; solid: boolean }) {
  const firstName = account.name.split(/[\s@]/)[0];
  const c = commonText[useLocale()];
  return (
    <NextLink
      href="/dashboard"
      aria-label={`${c.nav.yourAccount}${account.premium ? ` (${c.premium.member})` : ""}`}
      className={`flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1 text-[0.8125rem] font-medium transition-colors ${
        solid ? "text-obsidian hover:bg-obsidian/5" : "text-ivory hover:bg-ivory/10"
      }`}
    >
      <Avatar account={account} onDark={!solid} />
      <span className="max-w-[8rem] truncate" data-private>{firstName}</span>
      {account.premium ? <PremiumBadge planName={account.planName} tone={solid ? "dark" : "light"} iconOnly /> : null}
    </NextLink>
  );
}

/** Same footprint as the signed-in/out controls, shown while the session loads. */
export function AccountPlaceholder() {
  return <span aria-hidden className="inline-block h-10 w-[6.5rem]" />;
}
