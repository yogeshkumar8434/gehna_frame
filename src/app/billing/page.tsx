import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingClient } from "@/components/billing/BillingClient";
import { AppTabs } from "@/components/app/AppTabs";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { requireSession } from "@/lib/auth/session";
import { loadBillingConfig } from "@/lib/billing/config";
import { listLedger, type LedgerItem } from "@/lib/billing/credits";
import { getBillingSummary } from "@/lib/billing/service";
import { isRazorpayConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Credits & plans",
  robots: { index: false },
};

export default function BillingPage({ searchParams }: PageProps<"/billing">) {
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-20 sm:pt-36 sm:pb-28">
        <div className="mx-auto w-full max-w-5xl px-5">
          <AppTabs current="billing" />
          <p className="eyebrow text-champagne-deep">Billing</p>
          <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">Credits & plans</h1>
          <div className="mt-10">
            <Suspense fallback={<FormSkeleton rows={3} />}>
              <BillingDetails searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </main>
      <Footer anchorBase="/" />
    </>
  );
}

const REASON_LABEL: Record<LedgerItem["reason"], string> = {
  grant: "Bonus credits",
  purchase: "Purchase",
  subscription: "Monthly plan",
  generation: "Photo created",
  refund: "Refund",
  adjustment: "Adjustment",
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

async function BillingDetails({ searchParams }: { searchParams: PageProps<"/billing">["searchParams"] }) {
  const { user } = await requireSession("/billing");
  const [{ plan }, summary, ledger] = await Promise.all([
    searchParams,
    getBillingSummary(user.id),
    listLedger(user.id, 15).catch(() => [] as LedgerItem[]),
  ]);
  const config = loadBillingConfig();

  return (
    <div className="space-y-14">
      <BillingClient
        balance={summary.balance}
        lowCreditThreshold={summary.lowCreditThreshold}
        plans={config.plans}
        topUp={config.topUp}
        trial={summary.trialAvailable ? { priceInr: config.trial.priceInr, credits: config.trial.credits } : null}
        subscription={
          summary.subscription
            ? { ...summary.subscription, currentEnd: summary.subscription.currentEnd?.toISOString() ?? null }
            : null
        }
        paymentsEnabled={isRazorpayConfigured()}
        highlightPlan={typeof plan === "string" ? plan : undefined}
      />

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="font-display text-2xl text-obsidian">
          Credit history
        </h2>
        {ledger.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">No credit activity yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-obsidian/10 border-y border-obsidian/10">
            {ledger.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span>
                  <span className="font-medium text-obsidian">{REASON_LABEL[item.reason]}</span>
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
