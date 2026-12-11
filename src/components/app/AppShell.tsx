import NextLink from "next/link";
import type { ReactNode } from "react";
import { Coins } from "lucide-react";
import { PremiumBadge } from "@/components/landing/AccountChip";
import { Wordmark } from "@/components/landing/Brand";
import { MobileTabs, SidebarLinks } from "./SidebarNav";
import { SignOutButton } from "./SignOutButton";

export type ShellUser = { name: string; email: string; image: string | null };

type Props = {
  user: ShellUser;
  /** Null when the balance couldn't be loaded. */
  balance: number | null;
  premium: boolean;
  planName: string | null;
  children: ReactNode;
};

function Initial({ user, premium, size = "md" }: { user: ShellUser; premium: boolean; size?: "md" | "sm" }) {
  const dims = size === "sm" ? "size-8 text-xs" : "size-10 text-sm";
  const ring = premium ? "ring-2 ring-champagne ring-offset-2 ring-offset-white" : "";
  if (user.image) {
    // eslint-disable-next-line @next/next/no-img-element -- tiny remote avatar
    return <img data-private-media src={user.image} alt="" referrerPolicy="no-referrer" className={`${dims} ${ring} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span aria-hidden className={`${dims} ${ring} flex shrink-0 items-center justify-center rounded-full bg-obsidian font-medium text-champagne uppercase`}>
      {(user.name || user.email).trim().charAt(0) || "G"}
    </span>
  );
}

/**
 * The signed-in "dashboard" frame: a sidebar on large screens, a compact top
 * bar with scrollable tabs on phones.
 */
export function AppShell({ user, balance, premium, planName, children }: Props) {
  const name = user.name || user.email;
  const credits =
    balance === null ? null : (
      <NextLink
        href="/billing"
        className="flex items-center gap-2 rounded-full border border-obsidian/15 bg-white px-3 py-1.5 text-sm hover:border-obsidian/40"
      >
        <Coins aria-hidden className="size-4 text-champagne-deep" />
        <span className="font-medium tabular-nums">{balance}</span>
        <span className="text-ink-muted">{balance === 1 ? "credit" : "credits"}</span>
      </NextLink>
    );

  return (
    <div className="flex min-h-screen flex-1 bg-ivory">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-obsidian/10 bg-white lg:flex">
        <NextLink href="/" aria-label="GehnaFrame home page" className="block px-6 pt-7 pb-6">
          <Wordmark className="text-[1.4rem]" />
          <span className="mt-1 block text-[0.6rem] tracking-[0.3em] text-ink-muted uppercase">Jewellery studio</span>
        </NextLink>
        <nav aria-label="Your GehnaFrame" className="flex-1 overflow-y-auto border-t border-obsidian/10 py-4">
          <SidebarLinks />
        </nav>
        <div className="border-t border-obsidian/10 p-5">
          <div className="flex items-center gap-3">
            <Initial user={user} premium={premium} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" data-private>{name}</p>
              {premium ? (
                <PremiumBadge planName={planName} />
              ) : (
                <NextLink href="/billing" className="text-xs font-medium text-champagne-deep underline-offset-4 hover:underline">
                  Choose a plan
                </NextLink>
              )}
            </div>
          </div>
          {balance !== null ? <div className="mt-4">{credits}</div> : null}
          <SignOutButton className="mt-4 flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-ink-muted uppercase hover:text-obsidian" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 lg:hidden">
          <div className="flex h-14 items-center justify-between gap-3 border-b border-obsidian/10 bg-ivory px-4">
            <NextLink href="/" aria-label="GehnaFrame home page">
              <Wordmark className="text-[1.2rem]" />
            </NextLink>
            <div className="flex items-center gap-2">
              {credits}
              <NextLink href="/account" aria-label="Your account">
                <Initial user={user} premium={premium} size="sm" />
              </NextLink>
            </div>
          </div>
          <MobileTabs />
        </header>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
