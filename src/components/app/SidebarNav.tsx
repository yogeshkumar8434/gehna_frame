"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Coins, Images, LayoutDashboard, Sparkles, UserRound } from "lucide-react";
import { useLocale } from "@/i18n/LocaleProvider";
import { appText } from "@/i18n/messages/app";

/** `key` names the label in appText.shell.nav. */
export const APP_NAV = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/create", key: "create", icon: Sparkles },
  { href: "/photos", key: "photos", icon: Images },
  { href: "/billing", key: "billing", icon: Coins },
  { href: "/account", key: "account", icon: UserRound },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Vertical links for the desktop sidebar. */
export function SidebarLinks() {
  const pathname = usePathname();
  const t = appText[useLocale()].shell.nav;
  return (
    <ul className="space-y-1">
      {APP_NAV.map(({ href, key, icon: Icon }) => {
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
              {t[key]}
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
          {t.help}
        </NextLink>
      </li>
    </ul>
  );
}

/** Horizontal, scrollable tabs for phones and tablets. */
export function MobileTabs() {
  const pathname = usePathname();
  const t = appText[useLocale()].shell;
  return (
    <nav aria-label={t.navLabel} className="overflow-x-auto border-b border-obsidian/10 bg-white lg:hidden">
      <ul className="flex min-w-max px-2">
        {APP_NAV.map(({ href, key, icon: Icon }) => {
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
                {t.nav[key]}
              </NextLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
