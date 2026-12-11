import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense, type ReactNode } from "react";
import { ArrowLeft, CircleHelp, Images } from "lucide-react";
import { PremiumBadge } from "@/components/landing/AccountChip";
import { Wordmark } from "@/components/landing/primitives";
import { requireSession } from "@/lib/auth/session";
import { isPremiumStatus } from "@/lib/billing/premium";
import { currentSubscription } from "@/lib/billing/service";

export const metadata: Metadata = {
  title: "Create a photoshoot",
  description: "Upload a jewellery photo and generate a photorealistic, jewellery-focused model image.",
  robots: { index: false },
};

export default function CreateLayout({ children }: LayoutProps<"/create">) {
  return (
    <Suspense fallback={<StudioLoading />}>
      <SessionGate>{children}</SessionGate>
    </Suspense>
  );
}

/** Server-side session check (the proxy's cookie check is only optimistic). */
async function SessionGate({ children }: { children: ReactNode }) {
  const { user } = await requireSession("/create");
  // The plan only decorates the header; never block the studio on it.
  const subscription = await currentSubscription(user.id).catch(() => null);
  const premium = isPremiumStatus(subscription?.status);
  const displayName = user.name || user.email;

  return (
    <>
      <header className="border-b border-obsidian/10 bg-ivory">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <NextLink
              href="/"
              className="flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-obsidian"
            >
              <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
              <span>Home</span>
            </NextLink>
            <span aria-hidden className="h-5 w-px bg-obsidian/15" />
            <NextLink href="/" aria-label="GehnaFrame — home" className="shrink-0">
              <Wordmark className="text-[1.3rem]" />
            </NextLink>
          </div>
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <NextLink href="/photos" className="hidden items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-obsidian sm:flex">
              <Images aria-hidden className="size-4" strokeWidth={1.5} />
              My photos
            </NextLink>
            <NextLink
              href="/how-it-works"
              className="hidden items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-obsidian md:flex"
            >
              <CircleHelp aria-hidden className="size-4" strokeWidth={1.5} />
              How it works
            </NextLink>
            {premium ? (
              <PremiumBadge planName={subscription ? subscription.planId : null} />
            ) : (
              <NextLink
                href="/billing"
                className="hidden text-sm font-medium text-champagne-deep underline-offset-4 hover:underline sm:inline"
              >
                Upgrade
              </NextLink>
            )}
            <NextLink
              href="/account"
              className="flex min-w-0 items-center gap-2 text-sm text-ink-muted hover:text-obsidian"
            >
              <span
                aria-hidden
                className={`flex size-7 shrink-0 items-center justify-center rounded-full bg-obsidian text-xs font-medium text-champagne uppercase ${
                  premium ? "ring-2 ring-champagne ring-offset-1 ring-offset-ivory" : ""
                }`}
              >
                {displayName.trim().charAt(0) || "G"}
              </span>
              <span className="sr-only">Account: </span>
              <span className="hidden max-w-[10rem] truncate sm:inline">{displayName}</span>
            </NextLink>
          </div>
        </div>
      </header>
      {children}
    </>
  );
}

function StudioLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-ivory" role="status">
      <span className="eyebrow text-ink-muted">Opening your studio…</span>
    </div>
  );
}
