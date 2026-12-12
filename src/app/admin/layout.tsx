import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense, type ReactNode } from "react";
import { Wordmark } from "@/components/landing/primitives";
import { AdminNav, NavLinks } from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

/** Static chrome only; every admin page checks access itself (requireAdmin) behind Suspense. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    // Admin pages show other people's details: never recorded in session replay.
    <div className="min-h-full bg-ivory" data-private-media>
      <header className="border-b border-obsidian/10 bg-obsidian text-ivory on-dark">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <NextLink href="/" aria-label="GehnaFrame home page">
              <Wordmark tone="light" className="text-[1.2rem]" />
            </NextLink>
            <span className="eyebrow text-champagne">Admin</span>
          </div>
          <nav className="flex items-center gap-5 text-sm">
            <NextLink href="/create" className="text-ivory/80 hover:text-ivory">
              Studio
            </NextLink>
          </nav>
        </div>
      </header>
      <Suspense fallback={<NavLinks pathname={null} />}>
        <AdminNav />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
