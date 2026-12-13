import type { ReactNode } from "react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container } from "@/components/landing/primitives";
import { site } from "@/content/site";
import { localizedHref, type Locale } from "@/i18n/config";
import { legalText } from "@/i18n/messages/legal";

export type LegalSection = { id: string; title: string; body: ReactNode };

/**
 * Shared layout for policy pages: title, date, summary, contents and numbered
 * sections. `path` is the English page's path: translations link back to it.
 */
export function LegalPage({
  locale,
  path,
  title,
  lastUpdated,
  intro,
  summary,
  sections,
}: {
  locale: Locale;
  path: string;
  title: string;
  lastUpdated: string;
  intro: ReactNode;
  /** Optional "at a glance" points shown before the full text. */
  summary?: ReactNode[];
  sections: LegalSection[];
}) {
  const t = legalText[locale];
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36 sm:pb-32">
        <Container className="max-w-3xl">
          <p className="eyebrow flex items-center gap-3 text-champagne-deep">
            <span aria-hidden className="h-px w-8 bg-champagne" />
            {t.eyebrow}
          </p>
          <h1 className="mt-6 font-display text-display-md font-medium">{title}</h1>
          <p className="mt-4 text-sm text-ink-muted">{t.lastUpdated(lastUpdated)}</p>
          {t.englishPrevails ? (
            <p className="mt-6 border-l-2 border-champagne bg-white px-4 py-3 text-sm leading-relaxed text-ink-muted">
              {t.englishPrevails.before}
              <a href={localizedHref(path, "en")} hrefLang="en-IN" className="font-medium text-obsidian underline decoration-champagne underline-offset-4">
                {t.englishPrevails.link}
              </a>
              {t.englishPrevails.after}
            </p>
          ) : null}
          <div className="mt-8 space-y-4 text-[1.05rem] leading-relaxed text-ink-muted">{intro}</div>

          {summary?.length ? (
            <div className="mt-10 border border-obsidian/12 bg-white p-6 sm:p-8">
              <h2 className="eyebrow text-champagne-deep">{t.atAGlance}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-ink-muted">
                {summary.map((point, i) => (
                  <li key={i} className="pl-1">
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <nav aria-label={t.contents} className="mt-10">
            <h2 className="eyebrow text-champagne-deep">{t.contents}</h2>
            <ol className="mt-4 grid gap-x-8 gap-y-2 text-[0.95rem] sm:grid-cols-2">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-obsidian underline-offset-4 hover:underline">
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="mt-12 space-y-10">
            {sections.map((s, i) => (
              <section key={s.id} aria-labelledby={s.id} className="scroll-mt-28 border-t border-obsidian/12 pt-10">
                <h2 id={s.id} className="font-display text-[1.85rem] leading-tight font-medium">
                  {i + 1}. {s.title}
                </h2>
                <div className="mt-4 space-y-4 text-[1rem] leading-relaxed text-ink-muted [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-obsidian [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                  {s.body}
                </div>
              </section>
            ))}
          </div>
        </Container>
      </main>
      <Footer anchorBase="/" locale={locale} />
    </>
  );
}

/** Underlined mailto link to the public contact address. */
export function MailLink({ subject }: { subject?: string }) {
  const href = `mailto:${site.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
  return (
    <a href={href} className="font-medium text-obsidian underline decoration-champagne underline-offset-4">
      {site.email}
    </a>
  );
}
