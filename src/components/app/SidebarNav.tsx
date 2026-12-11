"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Coins, Images, LayoutDashboard, Sparkles, UserRound } from "lucide-react";

export const APP_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/create", label: "Create photo", icon: Sparkles },
  { href: "/photos", label: "My photos", icon: Images },
  { href: "/billing", label: "Plans & credits", icon: Coins },
  { href: "/account", label: "Account", icon: UserRound },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Vertical links for the desktop sidebar. */
export function SidebarLinks() {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {APP_NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <NextLink
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 px-6 py-3 text-[0.8rem] font-medium tracking-[0.14em] uppercase transition-colors ${
                active ? "bg-obsidian text-champagne" : "text-ink-muted hover:bg-obsidian/5 hover:text-obsidian"
              }`}
            >
              <Icon aria-hidden className="size-4" strokeWidth={1.5} />
              {label}
            </NextLink>
          </li>
        );
      })}
      <li>
        <NextLink
          href="/how-it-works"
          className="flex items-center gap-3 px-6 py-3 text-[0.8rem] font-medium tracking-[0.14em] text-ink-muted uppercase transition-colors hover:bg-obsidian/5 hover:text-obsidian"
        >
          <CircleHelp aria-hidden className="size-4" strokeWidth={1.5} />
          Help
        </NextLink>
      </li>
    </ul>
  );
}

/** Horizontal, scrollable tabs for phones and tablets. */
export function MobileTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Your GehnaFrame" className="overflow-x-auto border-b border-obsidian/10 bg-white lg:hidden">
      <ul className="flex min-w-max px-2">
        {APP_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <NextLink
                href={href}
                aria-current={active ? "page" : undefined}
                className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-medium ${
                  active ? "border-obsidian text-obsidian" : "border-transparent text-ink-muted"
                }`}
              >
                <Icon aria-hidden className="size-4" strokeWidth={1.5} />
                {label}
              </NextLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
