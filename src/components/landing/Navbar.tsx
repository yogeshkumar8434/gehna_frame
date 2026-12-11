"use client";

import NextLink from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { Button, Drawer, useOverlayState } from "@heroui/react";
import { ArrowRight, Languages, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { navItems, site } from "@/content/site";
import { useAccount } from "@/lib/auth/use-account";
import { AccountChip, AccountPlaceholder, Avatar, PremiumBadge } from "./AccountChip";
import { CtaLink, Wordmark } from "./primitives";
import { trackAttrs } from "@/lib/posthog/events";

type NavbarProps = {
  /**
   * "overlay": transparent over the dark hero, turning solid on scroll.
   * "solid": always solid (for pages without a dark hero).
   */
  variant?: "overlay" | "solid";
  /** Prefix for section anchors when rendered outside the landing page, e.g. "/". */
  anchorBase?: string;
};

export function Navbar({ variant = "overlay", anchorBase = "" }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const menu = useOverlayState();
  // While the session loads, a placeholder keeps the layout still (no "Sign In" flash).
  const account = useAccount();
  const signedIn = account.status === "signed-in";
  const cta = signedIn ? { href: site.links.create, label: "Open Studio" } : { href: site.links.create, label: "Get Started" };
  // English ⇄ Hindi homepage switch, always one tap away.
  const onHindi = usePathname() === "/hi";
  const language = onHindi ? { href: "/", label: "English", lang: "en" } : { href: "/hi", label: "हिंदी", lang: "hi" };

  useEffect(() => {
    if (variant === "solid") return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);

  const solid = variant === "solid" || scrolled;

  /** Close the drawer first, then scroll once its scroll lock is released. */
  function onMobileNav(event: MouseEvent<HTMLAnchorElement>, hash: string) {
    if (anchorBase) {
      menu.close();
      return;
    }
    event.preventDefault();
    menu.close();
    window.setTimeout(() => {
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", hash);
      target.focus({ preventScroll: true });
    }, 320);
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,color] duration-500 ease-[var(--ease-luxe)] ${
        solid
          ? "border-b border-obsidian/10 bg-ivory/95 text-obsidian backdrop-blur-sm"
          : "on-dark border-b border-transparent bg-transparent text-ivory"
      }`}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 w-full max-w-[90rem] items-center justify-between gap-6 px-5 sm:h-[4.5rem] sm:px-8 lg:px-12 xl:px-16"
      >
        <NextLink href={anchorBase || "#top"} aria-label={`${site.name} home page`} className="shrink-0">
          <Wordmark tone={solid ? "dark" : "light"} />
        </NextLink>

        <ul className="hidden items-center gap-7 lg:flex xl:gap-9">
          {navItems.map((item) => (
            <li key={item.href}>
              <a
                href={`${anchorBase}${item.href}`}
                className={`relative py-2 text-[0.8125rem] font-medium tracking-[0.06em] transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-champagne after:transition-transform after:duration-500 hover:after:scale-x-100 focus-visible:after:scale-x-100 ${
                  solid ? "text-obsidian/80 hover:text-obsidian" : "text-ivory/80 hover:text-ivory"
                }`}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 lg:flex">
          <NextLink
            href={language.href}
            // Prefetching /hi would download its Devanagari fonts (~140 KB) for every visitor.
            prefetch={false}
            lang={language.lang}
            hrefLang={language.lang}
            {...trackAttrs("language_switched", {
              to: onHindi ? "en" : "hi",
              from_path: onHindi ? "/hi" : "other",
            })}
            aria-label={onHindi ? "Read this page in English" : "हिंदी में पढ़ें (Hindi)"}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.8125rem] font-medium transition-colors ${
              solid
                ? "border-obsidian/15 text-obsidian/80 hover:border-obsidian hover:text-obsidian"
                : "border-ivory/25 text-ivory/85 hover:border-ivory hover:text-ivory"
            }`}
          >
            <Languages aria-hidden className="size-3.5" strokeWidth={1.5} />
            {language.label}
          </NextLink>
          {account.status === "loading" ? (
            <AccountPlaceholder />
          ) : signedIn ? (
            <AccountChip account={account} solid={solid} />
          ) : (
            <NextLink
              href={site.links.signIn}
              className={`px-3 py-2 text-[0.8125rem] font-medium tracking-[0.06em] transition-colors ${
                solid ? "text-obsidian/80 hover:text-obsidian" : "text-ivory/80 hover:text-ivory"
              }`}
            >
              Sign In
            </NextLink>
          )}
          <CtaLink href={cta.href} tone={solid ? "dark" : "light"} size="md">
            {cta.label}
          </CtaLink>
        </div>

        {/* Mobile */}
        <NextLink
          href={language.href}
          prefetch={false}
          lang={language.lang}
          hrefLang={language.lang}
          {...trackAttrs("language_switched", {
            to: onHindi ? "en" : "hi",
            from_path: onHindi ? "/hi" : "other",
          })}
          aria-label={onHindi ? "Read this page in English" : "हिंदी में पढ़ें (Hindi)"}
          className={`ml-auto mr-1 rounded-full border px-3 py-1.5 text-sm font-medium lg:hidden ${
            solid ? "border-obsidian/15 text-obsidian" : "border-ivory/25 text-ivory"
          }`}
        >
          {language.label}
        </NextLink>
        <Button
          isIconOnly
          variant="ghost"
          aria-label="Open menu"
          onPress={menu.open}
          className={`size-11 lg:hidden ${solid ? "text-obsidian" : "text-ivory hover:bg-ivory/10"}`}
        >
          <Menu className="size-6" strokeWidth={1.5} aria-hidden />
        </Button>
      </nav>

      <Drawer.Backdrop isOpen={menu.isOpen} onOpenChange={menu.setOpen}>
        <Drawer.Content placement="right" className="w-full max-w-sm">
          <Drawer.Dialog className="flex h-full flex-col bg-ivory text-obsidian">
            <Drawer.CloseTrigger className="top-4 right-4 size-11" aria-label="Close menu" />
            <Drawer.Header className="px-7 pt-6">
              <Drawer.Heading>
                <Wordmark />
                <span className="sr-only"> menu</span>
              </Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body className="px-7">
              <ul className="mt-6 flex flex-col">
                {navItems.map((item, i) => (
                  <li key={item.href} className="border-b border-obsidian/10">
                    <a
                      href={`${anchorBase}${item.href}`}
                      onClick={(e) => onMobileNav(e, item.href)}
                      className="group flex min-h-16 items-center justify-between gap-3 py-3 font-display text-[1.65rem] leading-none font-medium whitespace-nowrap"
                    >
                      <span>
                        <span className="mr-3 align-middle font-sans text-[0.6875rem] tracking-[0.2em] text-champagne-deep">
                          0{i + 1}
                        </span>
                        {item.label}
                      </span>
                      <ArrowRight
                        aria-hidden
                        strokeWidth={1.25}
                        className="size-5 -translate-x-1 opacity-40 transition group-hover:translate-x-0 group-hover:opacity-100"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </Drawer.Body>
            <Drawer.Footer className="flex flex-col items-stretch gap-3 px-7 pb-8">
              {signedIn ? (
                <NextLink
                  href="/account"
                  onClick={menu.close}
                  className="mb-1 flex items-center gap-3 border border-obsidian/10 bg-white p-3"
                >
                  <Avatar account={account} size="lg" />
                  <span className="min-w-0 flex-1" data-private>
                    <span className="block truncate text-sm font-medium">{account.name}</span>
                    <span className="block truncate text-xs text-ink-muted">{account.email}</span>
                  </span>
                  {account.premium ? <PremiumBadge planName={account.planName} /> : null}
                </NextLink>
              ) : null}
              <CtaLink href={cta.href} fullWidth onClick={menu.close}>
                {cta.label}
              </CtaLink>
              {account.status === "signed-out" ? (
                <CtaLink href={site.links.signIn} tone="outline-dark" fullWidth onClick={menu.close}>
                  Sign In
                </CtaLink>
              ) : signedIn ? (
                <CtaLink href="/account" tone="outline-dark" fullWidth onClick={menu.close}>
                  Your account
                </CtaLink>
              ) : null}
            </Drawer.Footer>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </header>
  );
}
