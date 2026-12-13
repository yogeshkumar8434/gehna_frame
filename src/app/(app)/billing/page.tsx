import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingClient } from "@/components/billing/BillingClient";
import { getServerFlag } from "@/lib/posthog/flags-server";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireSession } from "@/lib/auth/session";
import { loadBillingConfig } from "@/lib/billing/config";
import { listLedger, type LedgerItem } from "@/lib/billing/credits";
import { getBillingSummary } from "@/lib/billing/service";
import { formatInr } from "@/lib/billing/invoice-format";
import { listInvoicesForUser } from "@/lib/billing/invoices";
import NextLink from "next/link";
import { FileText } from "lucide-react";
import { isRazorpayConfigured } from "@/lib/env";
import { LANGUAGE_TAG, type Locale } from "@/i18n/config";
import { billingText } from "@/i18n/messages/billing";
import { getPreferredLocale } from "@/i18n/server";

export const metadata: Metadata = {
  title: "Credits & packs",
  robots: { index: false },
};

export default function BillingPage({ searchParams }: PageProps<"/billing">) {
  return (
    <>
      <main id="main" className="px-5 pt-8 pb-20 sm:px-8 sm:pt-12 lg:px-12">
        <div className="mx-auto w-full max-w-5xl">
          {/* The heading follows the visitor's saved language (a cookie), so it renders with the dynamic part. */}
          <Suspense fallback={<FormSkeleton rows={3} />}>
            <BillingDetails searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function BillingDetails({ searchParams }: { searchParams: PageProps<"/billing">["searchParams"] }) {
  const { user } = await requireSession("/billing");
  const [{ plan, invoices: invoicePage }, summary, ledger, checkoutPaused, locale] = await Promise.all([
    searchParams,
    getBillingSummary(user.id),
    listLedger(user.id, 15).catch(() => [] as LedgerItem[]),
    getServerFlag("pause-checkout", user.id),
    getPreferredLocale(),
  ]);
  const config = loadBillingConfig();
  const t = billingText[locale];
  const dateFormat = new Intl.DateTimeFormat(LANGUAGE_TAG[locale], { dateStyle: "medium", timeStyle: "short" });
  const sub = summary.subscription;

  return (
    <div className="space-y-14">
      <div>
        <p className="eyebrow text-champagne-deep">{t.eyebrow}</p>
        <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">{t.title}</h1>
      </div>
      <BillingClient
        locale={locale}
        balance={summary.balance}
        lowCreditThreshold={summary.lowCreditThreshold}
        packs={config.plans.map(({ id, priceInr, credits, recommended }) => ({ id, priceInr, credits, recommended }))}
        resolution={config.resolution}
        trial={summary.trialAvailable ? { priceInr: config.trial.priceInr, credits: config.trial.credits } : null}
        subscription={
          sub
            ? {
                planId: sub.planId,
                status: sub.status,
                creditsPerMonth: sub.creditsPerMonth,
                priceInr: sub.priceInr,
                currentEnd: sub.currentEnd?.toISOString() ?? null,
                cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
              }
            : null
        }
        paymentsEnabled={isRazorpayConfigured() && !checkoutPaused}
        checkoutPaused={checkoutPaused}
        highlightPlan={typeof plan === "string" ? plan : undefined}
      />

      <Suspense fallback={<FormSkeleton rows={2} />}>
        <InvoiceList locale={locale} userId={user.id} page={Number(Array.isArray(invoicePage) ? invoicePage[0] : invoicePage) || 1} />
      </Suspense>

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="font-display text-2xl text-obsidian">
          {t.history.heading}
        </h2>
        {ledger.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">{t.history.empty}</p>
        ) : (
          <ul className="mt-4 divide-y divide-obsidian/10 border-y border-obsidian/10">
            {ledger.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span>
                  <span className="font-medium text-obsidian">{t.history.reasons[item.reason]}</span>
                  {item.note ? <span className="text-ink-muted"> · {item.note}</span> : null}
                </span>
                <span className="flex items-center gap-4 text-ink-muted">
                  <time dateTime={item.createdAt.toISOString()}>{dateFormat.format(item.createdAt)}</time>
                  <span className={`w-12 text-right font-medium tabular-nums ${item.amount > 0 ? "text-[#2f5d3a]" : "text-obsidian"}`}>
                    {item.amount > 0 ? `+${item.amount}` : item.amount}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Paid invoices, newest first, 10 per page. Each opens a printable / downloadable invoice. */
async function InvoiceList({ locale, userId, page }: { locale: Locale; userId: string; page: number }) {
  const t = billingText[locale].invoices;
  const invoiceDate = new Intl.DateTimeFormat(LANGUAGE_TAG[locale], { dateStyle: "medium", timeZone: "Asia/Kolkata" });
  const list = await listInvoicesForUser(userId, page).catch(() => null);
  const href = (p: number) => `/billing?invoices=${p}#invoices`;
  return (
    <section id="invoices" aria-labelledby="invoices-heading" className="scroll-mt-24">
      <h2 id="invoices-heading" className="font-display text-2xl text-obsidian">
        {t.heading}
      </h2>
      {!list ? (
        <p className="mt-3 text-sm text-ink-muted">{t.loadError}</p>
      ) : list.total === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">{t.empty}</p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-obsidian/10 border-y border-obsidian/10">
            {list.rows.map((invoice) => (
              <li key={invoice._id.toHexString()} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm">
                <span className="flex items-start gap-3">
                  <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.5} />
                  <span>
                    <span className="font-medium text-obsidian">{invoice.description}</span>
                    <span className="block text-xs text-ink-muted">
                      {invoice.number} · {invoiceDate.format(invoice.paidAt)}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-5">
                  <span className="font-medium tabular-nums">{formatInr(invoice.amountPaise)}</span>
                  <NextLink
                    href={`/invoices/${invoice._id.toHexString()}`}
                    prefetch={false}
                    className="font-medium underline decoration-champagne underline-offset-4 hover:decoration-obsidian"
                  >
                    {t.view}
                  </NextLink>
                </span>
              </li>
            ))}
          </ul>
          {list.pages > 1 ? (
            <nav aria-label={t.pagesLabel} className="mt-3 flex items-center justify-between text-sm">
              {list.page > 1 ? <NextLink href={href(list.page - 1)}>{t.newer}</NextLink> : <span />}
              <span className="text-ink-muted">{t.page(list.page, list.pages)}</span>
              {list.page < list.pages ? <NextLink href={href(list.page + 1)}>{t.older}</NextLink> : <span />}
            </nav>
          ) : null}
        </>
      )}
    </section>
  );
}
