"use client";

import { captureClientException, track } from "@/lib/analytics";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buttonVariants } from "@heroui/styles";
import { AlertCircle, Check, CheckCircle2, Coins, Loader2, PhoneCall, Sparkles } from "lucide-react";
import type { PlanId } from "@/content/plans";
import { LANGUAGE_TAG, localizedHref, type Locale } from "@/i18n/config";
import { billingText } from "@/i18n/messages/billing";
import { pricingText, withResolution } from "@/i18n/messages/pricing";
import { openCheckout, type CheckoutSession } from "./razorpay-checkout";

/** A one-time credit pack, resolved on the server from billing config. */
export type BillingPackView = {
  id: PlanId;
  priceInr: number;
  credits: number;
  recommended: boolean;
};

/** A monthly plan bought before packs replaced subscriptions (still renews until cancelled). */
export type SubscriptionView = {
  planId: string;
  status: string;
  creditsPerMonth: number;
  priceInr: number;
  /** ISO date. */
  currentEnd: string | null;
  cancelAtPeriodEnd: boolean;
};

type Props = {
  locale: Locale;
  balance: number;
  lowCreditThreshold: number;
  packs: BillingPackView[];
  /** Output size shown in pack features (e.g. "2K"). */
  resolution: string;
  /** The one-time trial pack, or null once this account has bought anything. */
  trial: { priceInr: number; credits: number } | null;
  subscription: SubscriptionView | null;
  paymentsEnabled: boolean;
  /** "pause-checkout" kill switch is on: buying is switched off, with its own note. */
  checkoutPaused?: boolean;
  /** Pack chosen on the pricing page (/billing?plan=growth). */
  highlightPlan?: string;
};

type Purchase = { kind: "trial" } | { kind: "pack"; planId: PlanId };
type Busy = Purchase | { kind: "cancel" } | null;
type Notice = { tone: "success" | "error"; text: string } | null;

class SessionExpiredError extends Error {}

/** An API error with the server's stable code, so the page can show its own (translated) text. */
class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string | undefined,
  ) {
    super(message);
  }
}

async function postJson<T>(url: string, body: object): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as (T & { error?: string; errorCode?: string }) | null;
  if (response.status === 401) throw new SessionExpiredError("Please sign in again.");
  if (!response.ok || !payload) throw new ApiError(payload?.error || "", payload?.errorCode);
  return payload;
}

export function BillingClient({
  locale,
  balance,
  lowCreditThreshold,
  packs,
  resolution,
  trial,
  subscription,
  paymentsEnabled,
  checkoutPaused = false,
  highlightPlan,
}: Props) {
  const t = billingText[locale];
  const p = pricingText[locale];
  const tag = LANGUAGE_TAG[locale];
  const inr = new Intl.NumberFormat(tag, { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const inrPerPhoto = new Intl.NumberFormat(tag, { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const dateFormat = new Intl.DateTimeFormat(tag, { dateStyle: "medium" });

  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [shownBalance, setShownBalance] = useState(balance);

  const creditsFor = (purchase: Purchase) =>
    purchase.kind === "trial" ? (trial?.credits ?? 0) : (packs.find((pack) => pack.id === purchase.planId)?.credits ?? 0);
  /** The server's code, shown in the visitor's language (falls back to the server's English text). */
  const errorText = (error: unknown) =>
    error instanceof ApiError ? ((error.code && t.errors[error.code]) || error.message || t.errors.generic) : t.errors.generic;

  // An empty balance is a starting point (new accounts begin at 0), not a warning.
  const empty = shownBalance === 0;
  const low = !empty && shownBalance <= lowCreditThreshold;
  const isNew = !!trial;

  async function buy(next: Purchase) {
    if (busy) return;
    setBusy(next);
    setNotice(null);
    const tracked = { kind: next.kind, ...(next.kind === "pack" ? { plan: next.planId } : {}) };
    try {
      track("checkout_started", tracked);
      const session = await postJson<CheckoutSession>("/api/billing/checkout", next);
      const outcome = await openCheckout(session);
      if (outcome.status !== "paid") {
        // The window closed without a confirmed success. Ask the server to check
        // with Razorpay anyway: money taken on any attempt must become credits.
        const recovered = await recover();
        if (recovered) {
          track("checkout_completed", tracked);
          return;
        }
        if (outcome.status === "dismissed") {
          track("checkout_dismissed", tracked);
          return;
        }
        track("checkout_failed", { ...tracked, reason: "payment_failed" });
        setNotice({ tone: "error", text: `${outcome.message.trim().replace(/[.!]?$/, ".")} ${t.notices.notCharged}` });
        return;
      }
      let updated: number;
      try {
        ({ balance: updated } = await postJson<{ balance: number }>("/api/billing/confirm", {
          kind: session.kind,
          ...outcome.response,
        }));
      } catch (error) {
        // Razorpay says it was paid but our confirmation failed (network, server): recover from Razorpay.
        if (error instanceof SessionExpiredError || !(await recover())) throw error;
        track("checkout_completed", tracked);
        return;
      }
      setShownBalance(updated);
      track("checkout_completed", tracked);
      setNotice({ tone: "success", text: t.notices.paid(creditsFor(next)) });
      router.refresh();
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        router.push("/sign-in?next=%2Fbilling");
        return;
      }
      track("checkout_failed", { ...tracked, reason: "error" });
      if (!(error instanceof ApiError)) captureClientException(error, { source: "checkout" });
      setNotice({ tone: "error", text: errorText(error) });
    } finally {
      setBusy(null);
    }
  }

  /** Check with Razorpay for payments we haven't credited yet. True if credits were added. */
  async function recover(): Promise<boolean> {
    try {
      const result = await postJson<{ credited: number; balance: number }>("/api/billing/sync", {});
      if (result.credited > 0) {
        setShownBalance(result.balance);
        setNotice({ tone: "success", text: t.notices.recovered });
        router.refresh();
        return true;
      }
    } catch {
      // The server also re-checks the next time this page is opened.
    }
    return false;
  }

  // On opening this page, credit any payment Razorpay took that we never confirmed
  // (closed tab, failed-then-retried, missed webhook). Runs once, in the background.
  const recovered = useRef(false);
  useEffect(() => {
    if (recovered.current || !paymentsEnabled) return;
    recovered.current = true;
    void recover();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per page view
  }, []);

  /** Legacy monthly plans only: stop renewing at the end of the paid month. */
  async function cancel() {
    setBusy({ kind: "cancel" });
    setNotice(null);
    track("subscription_cancel_requested");
    try {
      await postJson("/api/billing/cancel", {});
      setConfirmCancel(false);
      setNotice({ tone: "success", text: t.notices.cancelled });
      router.refresh();
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        router.push("/sign-in?next=%2Fbilling");
        return;
      }
      setNotice({
        tone: "error",
        text: error instanceof ApiError && error.code === "not_found" ? t.errors.noPlanToCancel : error instanceof ApiError && error.code ? errorText(error) : t.errors.cancelFailed,
      });
    } finally {
      setBusy(null);
    }
  }

  const largest = Math.max(...packs.map((pack) => pack.credits));

  return (
    <div className="space-y-12">
      {notice ? (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`flex items-start gap-3 border p-4 text-sm ${
            notice.tone === "success" ? "border-[#2f5d3a]/30 bg-[#2f5d3a]/5 text-[#2f5d3a]" : "border-[#9b2c2c]/30 bg-[#9b2c2c]/5 text-[#9b2c2c]"
          }`}
        >
          {notice.tone === "success" ? <CheckCircle2 aria-hidden className="size-5 shrink-0" /> : <AlertCircle aria-hidden className="size-5 shrink-0" />}
          <p>{notice.text}</p>
        </div>
      ) : null}

      {!paymentsEnabled ? (
        <p role="status" className="border border-champagne/40 bg-cream/60 p-4 text-sm text-obsidian">
          {checkoutPaused ? t.paymentsPaused : t.paymentsSetup}
        </p>
      ) : null}

      {/* New accounts: the one-time trial pack is the first step. */}
      {trial ? (
        <section
          aria-labelledby="trial-heading"
          className="flex flex-col gap-5 border-2 border-champagne bg-cream/70 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <p className="eyebrow flex items-center gap-2 text-champagne-deep">
              <Sparkles aria-hidden className="size-4" /> {t.trial.eyebrow}
            </p>
            <h2 id="trial-heading" className="mt-2 font-display text-3xl text-obsidian">
              {t.trial.heading(trial.credits, inr.format(trial.priceInr))}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{t.trial.body}</p>
          </div>
          <button
            type="button"
            onClick={() => buy({ kind: "trial" })}
            disabled={!paymentsEnabled || !!busy}
            className={`${buttonVariants({ size: "lg" })} cta-dark min-h-12 shrink-0 gap-2 px-8 font-medium disabled:opacity-40`}
          >
            {busy?.kind === "trial" ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : <Sparkles aria-hidden className="size-4" />}
            {t.trial.cta(inr.format(trial.priceInr))}
          </button>
        </section>
      ) : null}

      {/* Balance */}
      <section
        aria-labelledby="balance-heading"
        className={`border p-6 sm:p-8 ${low ? "border-champagne-deep/40 bg-cream/60" : "border-obsidian/10 bg-white"}`}
      >
        <h2 id="balance-heading" className="eyebrow text-ink-muted">
          {t.balance.heading}
        </h2>
        <p className="mt-3 flex items-baseline gap-3">
          <span className="font-display text-6xl leading-none text-obsidian">{shownBalance}</span>
          <span className="text-sm text-ink-muted">{t.balance.photosLeft(shownBalance)}</span>
        </p>
        {empty ? (
          <p className="mt-4 text-sm text-ink-muted">{isNew ? t.balance.emptyNew : t.balance.emptyReturning}</p>
        ) : low ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-champagne-deep">
            <AlertCircle aria-hidden className="size-4" />
            {t.balance.low}
          </p>
        ) : (
          <p className="mt-4 text-sm text-ink-muted">{t.balance.normal}</p>
        )}
      </section>

      {/* A monthly plan bought before packs replaced subscriptions */}
      {subscription ? (
        <section aria-labelledby="plan-heading" className="border border-obsidian/10 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 id="plan-heading" className="eyebrow text-ink-muted">
                {t.subscription.heading}
              </h2>
              <p className="mt-2 font-display text-3xl text-obsidian">
                {p.packs[subscription.planId as PlanId]?.name ?? subscription.planId}
              </p>
              <p className="mt-1 text-sm text-ink-muted">{t.subscription.line(subscription.creditsPerMonth, inr.format(subscription.priceInr))}</p>
              <p className="mt-2 text-sm text-obsidian">
                {t.subscription.status[subscription.status] ?? subscription.status}
                {subscription.currentEnd
                  ? ` · ${(subscription.cancelAtPeriodEnd ? t.subscription.ends : t.subscription.renews)(dateFormat.format(new Date(subscription.currentEnd)))}`
                  : null}
              </p>
              <p className="mt-3 max-w-2xl text-sm text-ink-muted">{t.subscription.legacyNote}</p>
            </div>
            {!subscription.cancelAtPeriodEnd ? (
              confirmCancel ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-ink-muted">{t.subscription.confirmPrompt}</span>
                  <button type="button" onClick={cancel} disabled={!!busy} className={`${buttonVariants({ size: "sm" })} cta-dark gap-2`}>
                    {busy?.kind === "cancel" ? <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" /> : null}
                    {t.subscription.confirmYes}
                  </button>
                  <button type="button" onClick={() => setConfirmCancel(false)} className={`${buttonVariants({ size: "sm" })} cta-outline-dark`}>
                    {t.subscription.keep}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  disabled={!paymentsEnabled || !!busy}
                  className={`${buttonVariants({ size: "sm" })} cta-outline-dark`}
                >
                  {t.subscription.cancel}
                </button>
              )
            ) : null}
          </div>
        </section>
      ) : null}

      {/* One-time credit packs */}
      <section aria-labelledby="packs-heading" id="plans" className="scroll-mt-24">
        <h2 id="packs-heading" className={`font-display text-obsidian ${isNew ? "text-2xl" : "text-3xl"}`}>
          {isNew ? t.packs.headingNew : t.packs.headingReturning}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{isNew ? t.packs.subNew : t.packs.sub}</p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {packs.map((pack) => {
            const text = p.packs[pack.id];
            // New accounts: the trial pack above is the main step, so no pack is highlighted unless one was picked on the pricing page.
            const highlighted = highlightPlan ? highlightPlan === pack.id : !isNew && pack.recommended;
            const working = busy?.kind === "pack" && busy.planId === pack.id;
            const muted = highlighted ? "text-taupe" : "text-ink-muted";
            return (
              <article
                key={pack.id}
                aria-labelledby={`pack-${pack.id}`}
                className={`flex flex-col border p-6 ${highlighted ? "on-dark border-obsidian bg-obsidian text-ivory" : "border-obsidian/10 bg-white text-obsidian"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 id={`pack-${pack.id}`} className="font-display text-2xl">
                    {text.name}
                  </h3>
                  {text.badge ? (
                    <span className={`eyebrow text-[0.6rem] ${highlighted ? "text-champagne" : "text-champagne-deep"}`}>{text.badge}</span>
                  ) : null}
                </div>
                <p className="mt-4 font-display text-4xl leading-none">{inr.format(pack.priceInr)}</p>
                <p className={`mt-1 text-xs tracking-[0.12em] uppercase ${muted}`}>{t.packs.oneTime}</p>
                <p className={`mt-2 flex items-center gap-2 text-sm ${muted}`}>
                  <Coins aria-hidden className="size-4" />
                  {t.packs.photos(pack.credits)} · {t.packs.perPhoto(inrPerPhoto.format(pack.priceInr / pack.credits))}
                </p>
                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {withResolution(text.features, resolution).map((feature) => (
                    <li key={feature} className="flex gap-2">
                      <Check aria-hidden className={`mt-0.5 size-4 shrink-0 ${highlighted ? "text-champagne" : "text-champagne-deep"}`} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => buy({ kind: "pack", planId: pack.id })}
                  disabled={!paymentsEnabled || !!busy}
                  className={`${buttonVariants({ size: "lg", fullWidth: true })} ${highlighted ? "cta-light" : isNew ? "cta-outline-dark" : "cta-dark"} mt-6 min-h-12 gap-2 font-medium disabled:opacity-40`}
                >
                  {working ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : null}
                  {t.packs.cta(text.name)}
                </button>
              </article>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-champagne-deep/30 bg-cream/60 px-5 py-4 text-sm">
          <p>
            <span className="font-medium">{t.custom.lead(largest)}</span> <span className="text-ink-muted">{t.custom.sub}</span>
          </p>
          <NextLink href={localizedHref("/custom-order", locale)} className="flex items-center gap-2 font-medium underline decoration-champagne underline-offset-4">
            <PhoneCall aria-hidden className="size-4" />
            {t.custom.cta}
          </NextLink>
        </div>
        <p className="mt-6 text-xs text-ink-muted">
          {t.finePrint}{" "}
          <NextLink href={localizedHref("/refund-policy", locale)} className="underline underline-offset-2">
            {t.refundLink}
          </NextLink>
          .
        </p>
      </section>
    </div>
  );
}
