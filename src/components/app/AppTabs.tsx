import NextLink from "next/link";
import { Coins, Images, Sparkles, UserRound } from "lucide-react";

export type AppTab = "studio" | "photos" | "billing" | "account";

const TABS: { id: AppTab; href: string; label: string; icon: typeof Sparkles }[] = [
  { id: "studio", href: "/create", label: "Studio", icon: Sparkles },
  { id: "photos", href: "/photos", label: "My photos", icon: Images },
  { id: "billing", href: "/billing", label: "Credits & plans", icon: Coins },
  { id: "account", href: "/account", label: "Account", icon: UserRound },
];

/** Navigation between the signed-in pages (the "dashboard"). */
export function AppTabs({ current }: { current: AppTab }) {
  return (
    <nav aria-label="Your GehnaFrame" className="-mx-5 mb-10 overflow-x-auto px-5">
      <ul className="flex min-w-max gap-1 border-b border-obsidian/12">
        {TABS.map(({ id, href, label, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id}>
              <NextLink
                href={href}
                aria-current={active ? "page" : undefined}
                className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors sm:px-4 ${
                  active ? "border-obsidian text-obsidian" : "border-transparent text-ink-muted hover:text-obsidian"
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
