import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense, type ReactNode } from "react";
import { Wordmark } from "@/components/landing/primitives";
import { requireSession } from "@/lib/auth/session";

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
  return (
    <>
      <header className="border-b border-obsidian/10 bg-ivory">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <NextLink href="/" aria-label="GehnaFrame — home">
            <Wordmark className="text-[1.3rem]" />
          </NextLink>
          <NextLink href="/account" className="truncate text-sm text-ink-muted underline-offset-4 hover:text-obsidian hover:underline">
            <span className="sr-only">Account: </span>
            {user.name || user.email}
          </NextLink>
        </div>
      </header>
      {children}
    </>
  );
}

function StudioLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-stone-50" role="status">
      <span className="text-sm text-stone-500">Loading your studio…</span>
    </div>
  );
}
