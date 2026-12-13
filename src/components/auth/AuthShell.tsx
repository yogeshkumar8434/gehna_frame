import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { authText, type AuthPage } from "@/i18n/messages/auth";
import { getPreferredLocale } from "@/i18n/server";
import { FormSkeleton } from "./FormSkeleton";

type Props = {
  /** Which page's heading to show (authText.pages). */
  page: AuthPage;
  children: ReactNode;
  wide?: boolean;
};

/**
 * Shared frame for sign-in, sign-up and password pages. They have one URL in
 * both languages and follow the visitor's saved language (gf_lang cookie), so
 * the frame renders per request behind Suspense. The forms inside read the
 * language with useLocale(), and the language switch re-renders the page in
 * place (router.refresh()) without losing what was typed.
 */
export function AuthShell(props: Props) {
  return (
    <Suspense fallback={<AuthShellLoading wide={props.wide} />}>
      <LocalizedAuthShell {...props} />
    </Suspense>
  );
}

async function LocalizedAuthShell({ page, children, wide = false }: Props) {
  const locale = await getPreferredLocale();
  const { eyebrow, title, description } = authText[locale].pages[page];
  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="contents">
        <Navbar variant="solid" anchorBase="/" />
        <main id="main" className="flex flex-1 bg-ivory pt-28 pb-20 sm:pt-36 sm:pb-28">
          <div className={`mx-auto w-full px-5 ${wide ? "max-w-3xl" : "max-w-md"}`}>
            <p className="eyebrow text-champagne-deep">{eyebrow}</p>
            <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">{title}</h1>
            {description ? <div className="mt-4 leading-relaxed text-ink-muted">{description}</div> : null}
            <div className="mt-9 border border-obsidian/10 bg-white p-6 sm:p-8">{children}</div>
          </div>
        </main>
        <Footer anchorBase="/" locale={locale} />
      </div>
    </LocaleProvider>
  );
}

/** Static placeholder (no text: the language is only known per request). */
function AuthShellLoading({ wide = false }: { wide?: boolean }) {
  return (
    <main id="main" className="flex flex-1 bg-ivory pt-28 pb-20 sm:pt-36 sm:pb-28">
      <div className={`mx-auto w-full px-5 ${wide ? "max-w-3xl" : "max-w-md"}`}>
        <div aria-hidden className="h-3 w-24 rounded-sm bg-champagne/30" />
        <div aria-hidden className="mt-5 h-10 w-3/4 rounded-sm bg-obsidian/10" />
        <div className="mt-9 border border-obsidian/10 bg-white p-6 sm:p-8">
          <FormSkeleton />
        </div>
      </div>
    </main>
  );
}
