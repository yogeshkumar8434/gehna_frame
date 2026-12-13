"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";

const LINKS: [string, string][] = [
  ["/admin", "Overview"],
  ["/admin/users", "Users"],
  ["/admin/payments", "Payments"],
  ["/admin/invoices", "Invoices"],
  ["/admin/subscriptions", "Plans"],
  ["/admin/photos", "Photos"],
  ["/admin/messages", "Messages"],
  ["/admin/feedback", "Photo feedback"],
  ["/admin/ledger", "Credit ledger"],
  ["/admin/audit", "Audit log"],
];

/** Active section comes from the URL, so it streams in; the fallback is the same nav without a highlight. */
export function AdminNav() {
  return <NavLinks pathname={usePathname()} />;
}

export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin sections" className="border-b border-obsidian/10 bg-white">
      <div className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-2 sm:px-4">
        {LINKS.map(([href, label]) => {
          const active = !!pathname && (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
          return (
            <NextLink
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 border-b-2 px-3 py-3 text-sm whitespace-nowrap ${
                active ? "border-obsidian font-medium text-obsidian" : "border-transparent text-ink-muted hover:text-obsidian"
              }`}
            >
              {label}
            </NextLink>
          );
        })}
      </div>
    </nav>
  );
}
