"use client";

import { captureClientException, track } from "@/lib/analytics";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buttonVariants } from "@heroui/styles";
import { AlertCircle, Check, CheckCircle2, Coins, Loader2, PhoneCall, Plus, Sparkles } from "lucide-react";
import type { PlanId } from "@/content/plans";
import { openCheckout, type CheckoutSession } from "./razorpay-checkout";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inrPerPhoto = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

export type BillingPlanView = {
  id: PlanId;
  name: string;
  audience: string;
  features: string[];
  priceInr: number;
  creditsPerMonth: number;
  recommended: boolean;
  badge: string | null;
};

export type SubscriptionView = {
  planId: string;
  planName: string;
  status: string;
  creditsPerMonth: number;
  priceInr: number;
  /** ISO date. */
  currentEnd: string | null;
  cancelAtPeriodEnd: boolean;
};

type Props = {
  balance: number;
  lowCreditThreshold: number;
  plans: BillingPlanView[];
  topUp: { priceInr: number; credits: number };
  /** The one-time trial pack, or null once this account has bought anything. */
  trial: { priceInr: number; credits: number } | null;
  subscription: SubscriptionView | null;
  paymentsEnabled: boolean;
  /** "pause-checkout" kill switch is on: buying is switched off, with its own note. */
  checkoutPaused?: boolean;
  highlightPlan?: string;
};

type Busy = { kind: "topup" } | { kind: "trial" } | { kind: "pack"; planId: PlanId } | { kind: "subscription"; planId: PlanId } | { kind: "cancel" } | null;
type Notice = { tone: "success" | "error"; text: string } | null;

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  authenticated: "Starting",
  pending: "Payment retrying",
  halted: "Payment failed",
  paused: "Paused",
};

class SessionExpiredError extends Error {}

async function postJson<T>(url: string, body: object): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (response.status === 401) throw new SessionExpiredError("Please sign in again.");
  if (!response.ok || !payload) throw new Error(payload?.error || "Something went wrong. Please try again.");
  return payload;
}

export function BillingClient({ balance, lowCreditThreshold, plans, topUp, trial, subscription, paymentsEnabled, checkoutPaused = false, highlightPlan }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [shownBalance, setShownBalance] = useState(balance);

  const planName = (id: string) => plans.find((p) => p.id === id)?.name ?? id;
  const creditsFor = (next: Exclude<Busy, null | { kind: "cancel" }>) =>
    next.kind === "trial" && trial ? trial.credits : next.kind === "pack" ? (plans.find((p) => p.id === next.planId)?.creditsPerMonth ?? 0) : topUp.credits;
  const currentPlan = subscription ? plans.find((p) => p.id === subscription.planId) : undefined;

  // An empty balance is a starting point (new accounts begin at 0), not a warning.
  const empty = shownBalance === 0;
  const low = !empty && shownBalance <= lowCreditThreshold;

  async function buy(next: Exclude<Busy, null | { kind: "cancel" }>) {
    if (busy) return;
    setBusy(next);
    setNotice(null);
    const switching = next.kind === "subscription" && !!subscription;
    const tracked = { kind: switching ? ("switch" as const) : next.kind, ...("planId" in next ? { plan: next.planId } : {}) };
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
        setNotice({ tone: "error", text: `${outcome.message.trim().replace(/[.!]?$/, ".")} You haven't been charged for this attempt.` });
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
      setNotice({
        tone: "success",
        text:
          next.kind === "subscription"
            ? switching
              ? `You're now on the ${planName(next.planId)} plan and its credits have been added. Your previous plan won't renew; credits you already had stay.`
              : "You're subscribed. Your monthly credits have been added."
            : `Payment received. ${creditsFor(next)} credits added. Open the studio to create your photos.`,
      });
      router.refresh();
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        router.push("/sign-in?next=%2Fbilling");
        return;
      }
      track("checkout_failed", { ...tracked, reason: "error" });
      if (!(error instanceof Error) || !error.message) captureClientException(error, { source: "checkout" });
      setNotice({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Something went wrong. If you were charged, your credits will appear within a few minutes (refresh this page to check).",
      });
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
        setNotice({ tone: "success", text: "Payment received and your credits have been added. Open the studio to create your photos." });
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

  async function cancel() {
    setBusy({ kind: "cancel" });
    setNotice(null);
    track("subscription_cancel_requested");
    try {
      await postJson("/api/billing/cancel", {});
      setConfirmCancel(false);
      setNotice({ tone: "success", text: "Your plan won't renew. Your credits stay in your account." });
      router.refresh();
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        router.push("/sign-in?next=%2Fbilling");
        return;
      }
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "Couldn't cancel. Please try again." });
    } finally {
      setBusy(null);
    }
  }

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
          {checkoutPaused
            ? "Payments are paused for a short while. Your plan and credits are unaffected. Please check back soon, or contact us if you need credits now."
            : "Online payments are being set up. Please check back shortly, or contact us if you need credits now."}
        </p>
      ) : null}

      {/* One-time trial pack, for first purchases only */}
      {trial ? (
        <section
          aria-labelledby="trial-heading"
          className="flex flex-col gap-5 border-2 border-champagne bg-cream/70 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <p className="eyebrow flex items-center gap-2 text-champagne-deep">
              <Sparkles aria-hidden className="size-4" /> New here? Start small
            </p>
            <h2 id="trial-heading" className="mt-2 font-display text-3xl text-obsidian">
              Trial pack · {trial.credits} photos for {inr.format(trial.priceInr)}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              One-time payment, no subscription. Try every style on your own jewellery. Available once per account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => buy({ kind: "trial" })}
            disabled={!paymentsEnabled || !!busy}
            className={`${buttonVariants({ size: "lg" })} cta-dark min-h-12 shrink-0 gap-2 px-8 font-medium disabled:opacity-40`}
          >
            {busy?.kind === "trial" ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : <Sparkles aria-hidden className="size-4" />}
            Buy for {inr.format(trial.priceInr)}
          </button>
        </section>
      ) : null}

      {/* Balance + top-up */}
      <section aria-labelledby="balance-heading" className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className={`border p-6 sm:p-8 ${low ? "border-champagne-deep/40 bg-cream/60" : "border-obsidian/10 bg-white"}`}>
          <h2 id="balance-heading" className="eyebrow text-ink-muted">
            Your credits
          </h2>
          <p className="mt-3 flex items-baseline gap-3">
            <span className="font-display text-6xl leading-none text-obsidian">{shownBalance}</span>
            <span className="text-sm text-ink-muted">{shownBalance === 1 ? "photo left" : "photos left"}</span>
          </p>
          {empty ? (
            <p className="mt-4 text-sm text-ink-muted">
              Choose a monthly plan or buy a top-up pack below to start creating. 1 credit = 1 photo.
            </p>
          ) : low ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-champagne-deep">
              <AlertCircle aria-hidden className="size-4" />
              Running low. Top up so you don&apos;t run out.
            </p>
          ) : (
            <p className="mt-4 text-sm text-ink-muted">1 credit = 1 photo. Failed photos are refunded automatically.</p>
          )}
        </div>

        <div className="flex flex-col justify-between border border-obsidian/10 bg-white p-6 sm:p-8">
          <div>
            <h2 className="eyebrow text-ink-muted">Top up</h2>
            <p className="mt-3 font-display text-3xl text-obsidian">
              {topUp.credits} credits <span className="text-ink-muted">· {inr.format(topUp.priceInr)}</span>
            </p>
            <p className="mt-1 text-sm text-ink-muted">One-time payment. Never expires.</p>
          </div>
          <button
            type="button"
            onClick={() => buy({ kind: "topup" })}
            disabled={!paymentsEnabled || !!busy}
            className={`${buttonVariants({ size: "lg", fullWidth: true })} cta-dark mt-6 min-h-12 gap-2 font-medium disabled:opacity-40`}
          >
            {busy?.kind === "topup" ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : <Plus aria-hidden className="size-4" />}
            Add {topUp.credits} credits
          </button>
        </div>
      </section>

      {/* Current plan */}
      {subscription ? (
        <section aria-labelledby="plan-heading" className="border border-obsidian/10 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 id="plan-heading" className="eyebrow text-ink-muted">
                Your plan
              </h2>
              <p className="mt-2 font-display text-3xl text-obsidian">{subscription.planName}</p>
              <p className="mt-1 text-sm text-ink-muted">
                {subscription.creditsPerMonth} credits every month · {inr.format(subscription.priceInr)}/month
              </p>
              <p className="mt-2 text-sm text-obsidian">
                {STATUS_LABEL[subscription.status] ?? subscription.status}
                {subscription.currentEnd
                  ? subscription.cancelAtPeriodEnd
                    ? ` · ends ${dateFormat.format(new Date(subscription.currentEnd))}`
                    : ` · renews ${dateFormat.format(new Date(subscription.currentEnd))}`
                  : null}
              </p>
            </div>
            {!subscription.cancelAtPeriodEnd ? (
              confirmCancel ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-ink-muted">Stop renewing?</span>
                  <button
                    type="button"
                    onClick={cancel}
                    disabled={!!busy}
                    className={`${buttonVariants({ size: "sm" })} cta-dark gap-2`}
                  >
                    {busy?.kind === "cancel" ? <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" /> : null}
                    Yes, cancel
                  </button>
                  <button type="button" onClick={() => setConfirmCancel(false)} className={`${buttonVariants({ size: "sm" })} cta-outline-dark`}>
                    Keep plan
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  disabled={!paymentsEnabled || !!busy}
                  className={`${buttonVariants({ size: "sm" })} cta-outline-dark`}
                >
                  Cancel plan
                </button>
              )
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Plans */}
      <section aria-labelledby="plans-heading" id="plans" className="scroll-mt-24">
        <h2 id="plans-heading" className="font-display text-3xl text-obsidian">
          {subscription ? "Need more photos?" : "Choose a monthly plan"}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {subscription
            ? "Ran out before your plan renews? Buy your plan's credits again any time, or move to a bigger plan. Unused credits always roll over."
            : "Fresh credits every month. Unused credits roll over."}
        </p>

        {subscription && currentPlan && !subscription.cancelAtPeriodEnd ? (
          <div className="mt-6 flex flex-col gap-4 border-2 border-obsidian bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow text-champagne-deep">Your plan · {currentPlan.name}</p>
              <p className="mt-2 font-display text-2xl text-obsidian">
                {currentPlan.creditsPerMonth} more credits now · {inr.format(currentPlan.priceInr)}
              </p>
              <p className="mt-1 text-sm text-ink-muted">One-time payment at your plan&rsquo;s price. Your plan keeps renewing as usual.</p>
            </div>
            <button
              type="button"
              onClick={() => buy({ kind: "pack", planId: currentPlan.id })}
              disabled={!paymentsEnabled || !!busy}
              className={`${buttonVariants({ size: "lg" })} cta-dark min-h-12 shrink-0 gap-2 px-8 font-medium disabled:opacity-40`}
            >
              {busy?.kind === "pack" ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : <Plus aria-hidden className="size-4" />}
              Buy {currentPlan.creditsPerMonth} credits
            </button>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => {
            const current = subscription?.planId === plan.id;
            // While a plan is renewing, its own card points to the refill above instead of a second subscription.
            const isRenewingPlan = current && !subscription?.cancelAtPeriodEnd;
            const highlighted = !isRenewingPlan && (highlightPlan ? highlightPlan === plan.id : !subscription && plan.recommended);
            const working = busy?.kind === "subscription" && busy.planId === plan.id;
            const upgrade = !!subscription && plan.priceInr > subscription.priceInr;
            const label = isRenewingPlan
              ? "Your current plan"
              : !subscription
                ? `Choose ${plan.name}`
                : current
                  ? `Restart ${plan.name}`
                  : `${upgrade ? "Upgrade" : "Switch"} to ${plan.name}`;
            return (
              <article
                key={plan.id}
                aria-labelledby={`plan-${plan.id}`}
                className={`flex flex-col border p-6 ${
                  highlighted
                    ? "border-obsidian bg-obsidian text-ivory on-dark"
                    : isRenewingPlan
                      ? "border-obsidian/40 bg-cream/50 text-obsidian"
                      : "border-obsidian/10 bg-white text-obsidian"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 id={`plan-${plan.id}`} className="font-display text-2xl">
                    {plan.name}
                  </h3>
                  {isRenewingPlan ? (
                    <span className="eyebrow text-[0.6rem] text-champagne-deep">Current</span>
                  ) : plan.badge ? (
                    <span className={`eyebrow text-[0.6rem] ${highlighted ? "text-champagne" : "text-champagne-deep"}`}>{plan.badge}</span>
                  ) : null}
                </div>
                <p className="mt-4 font-display text-4xl leading-none">
                  {inr.format(plan.priceInr)}
                  <span className={`ml-1 font-sans text-sm ${highlighted ? "text-taupe" : "text-ink-muted"}`}>/month</span>
                </p>
                <p className={`mt-2 flex items-center gap-2 text-sm ${highlighted ? "text-taupe" : "text-ink-muted"}`}>
                  <Coins aria-hidden className="size-4" />
                  {plan.creditsPerMonth} photos / month · {inrPerPhoto.format(plan.priceInr / plan.creditsPerMonth)} per photo
                </p>
                <p className={`mt-1 text-xs ${highlighted ? "text-taupe" : "text-ink-muted"}`}>Billed monthly. Renews until you cancel.</p>
                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2">
                      <Check aria-hidden className={`mt-0.5 size-4 shrink-0 ${highlighted ? "text-champagne" : "text-champagne-deep"}`} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => buy({ kind: "subscription", planId: plan.id })}
                  disabled={!paymentsEnabled || !!busy || isRenewingPlan}
                  className={`${buttonVariants({ size: "lg", fullWidth: true })} ${highlighted ? "cta-light" : isRenewingPlan ? "cta-outline-dark" : "cta-dark"} mt-6 min-h-12 gap-2 font-medium disabled:opacity-40`}
                >
                  {working ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : null}
                  {label}
                </button>
                {subscription && !isRenewingPlan ? (
                  <p className={`mt-2 text-xs ${highlighted ? "text-taupe" : "text-ink-muted"}`}>
                    Starts today with {plan.creditsPerMonth} credits.{current ? "" : ` Your ${subscription.planName} plan stops renewing.`}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-champagne-deep/30 bg-cream/60 px-5 py-4 text-sm">
          <p>
            <span className="font-medium">Need more than {Math.max(...plans.map((p) => p.creditsPerMonth))} photos a month?</span>{" "}
            <span className="text-ink-muted">Get a custom price for bulk orders.</span>
          </p>
          <NextLink href="/custom-order" className="flex items-center gap-2 font-medium underline decoration-champagne underline-offset-4">
            <PhoneCall aria-hidden className="size-4" />
            Request a call
          </NextLink>
        </div>
        <p className="mt-6 text-xs text-ink-muted">
          Prices are in Indian rupees and are the full amount you pay, with no extra fees added at checkout. Monthly plans renew
          automatically each month until you cancel; trial and top-up packs are one-time payments. Payments are processed securely by
          Razorpay (UPI, cards, netbanking). All payments are final; see our{" "}
          <NextLink href="/refund-policy" className="underline underline-offset-2">
            Cancellation &amp; Refund Policy
          </NextLink>
          .
        </p>
      </section>
    </div>
  );
}
