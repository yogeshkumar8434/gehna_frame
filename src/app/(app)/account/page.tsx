import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountActions } from "@/components/auth/AccountActions";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { PremiumBadge } from "@/components/landing/AccountChip";
import { CtaLink } from "@/components/landing/primitives";
import { isPremiumStatus } from "@/lib/billing/premium";
import { requireSession } from "@/lib/auth/session";
import { getBillingSummary } from "@/lib/billing/service";
import { listRecentGenerations, type GenerationSummary } from "@/lib/db/generations";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <main id="main" className="px-5 pt-8 pb-20 sm:px-8 sm:pt-12 lg:px-12">
      <div className="mx-auto w-full max-w-3xl">
        <p className="eyebrow text-champagne-deep">Account</p>
        <h1 className="mt-4 font-display text-[2.5rem] leading-[1.05] font-medium sm:text-5xl">Your account</h1>
        <div className="mt-9 border border-obsidian/10 bg-white p-6 sm:p-8">
          <Suspense fallback={<FormSkeleton rows={2} />}>
            <AccountDetails />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

const STATUS_LABEL: Record<GenerationSummary["status"], string> = {
  processing: "In progress",
  succeeded: "Completed",
  rejected: "Not jewellery",
  failed: "Failed",
  cancelled: "Cancelled",
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Reads the session at request time, so it streams in behind the Suspense boundary. */
async function AccountDetails() {
  const { user } = await requireSession("/account");
  const [recent, billing] = await Promise.all([
    listRecentGenerations(user.id).catch((error: unknown) => {
      console.error("[account] could not load generations:", error instanceof Error ? error.message : error);
      return null;
    }),
    getBillingSummary(user.id).catch((error: unknown) => {
      console.error("[account] could not load billing:", error instanceof Error ? error.message : error);
      return null;
    }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <dl className="grid gap-5 sm:grid-cols-2">
        <div>
          <dt className="eyebrow text-ink-muted">Name</dt>
          <dd className="mt-1.5 break-words">{user.name || "—"}</dd>
        </div>
        <div>
          <dt className="eyebrow text-ink-muted">Email</dt>
          <dd className="mt-1.5">
            <span className="break-all">{user.email}</span>{" "}
            <span className="text-sm whitespace-nowrap text-ink-muted">{user.emailVerified ? "(verified)" : "(not verified)"}</span>
          </dd>
        </div>
      </dl>

      {billing ? (
        <section
          aria-labelledby="credits-heading"
          className={`flex flex-wrap items-center justify-between gap-4 border p-5 ${
            billing.balance > 0 && billing.balance <= billing.lowCreditThreshold ? "border-champagne-deep/30 bg-cream/60" : "border-obsidian/10"
          }`}
        >
          <div>
            <h2 id="credits-heading" className="eyebrow flex items-center gap-3 text-ink-muted">
              Credits
              {isPremiumStatus(billing.subscription?.status) ? <PremiumBadge planName={billing.subscription?.planName} /> : null}
            </h2>
            <p className="mt-1.5">
              <span className="font-display text-3xl">{billing.balance}</span>{" "}
              <span className="text-sm text-ink-muted">
                {billing.subscription ? `· ${billing.subscription.planName} plan` : "· no plan yet"}
                {billing.balance > 0 && billing.balance <= billing.lowCreditThreshold ? " · running low" : ""}
              </span>
            </p>
          </div>
          <CtaLink href="/billing" size="md">
            {billing.balance === 0 && !billing.subscription ? "Choose a plan" : billing.balance <= billing.lowCreditThreshold ? "Add credits" : "Credits & plans"}
          </CtaLink>
        </section>
      ) : null}

      <section aria-labelledby="recent-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="recent-heading" className="font-display text-2xl font-medium">
            Recent photoshoots
          </h2>
          <a href="/photos" className="text-sm font-medium underline decoration-champagne underline-offset-4">
            See all photos
          </a>
          <CtaLink href="/create" size="md">
            New photoshoot
          </CtaLink>
        </div>
        {recent === null ? (
          <p className="mt-4 text-sm text-ink-muted">Your photoshoot history couldn&apos;t be loaded. Please refresh to try again.</p>
        ) : recent.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">You haven&apos;t created a photoshoot yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-obsidian/10 border-y border-obsidian/10">
            {recent.map((run) => (
              <li key={run.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span className="font-medium capitalize">{run.jewelleryType ?? "Jewellery"}</span>
                <span className="text-ink-muted">
                  {STATUS_LABEL[run.status]} · <time dateTime={run.createdAt.toISOString()}>{dateFormat.format(run.createdAt)}</time>
                  {run.hasImage ? (
                    <>
                      {" · "}
                      <a href={`/api/generations/${run.id}/image`} target="_blank" rel="noopener noreferrer" className="text-obsidian underline-offset-4 hover:underline">
                        View<span className="sr-only"> {run.jewelleryType ?? "photo"} (opens in a new tab)</span>
                      </a>
                      {" · "}
                      <a href={`/api/generations/${run.id}/image?download=1`} className="text-obsidian underline-offset-4 hover:underline">
                        Download<span className="sr-only"> {run.jewelleryType ?? "photo"}</span>
                      </a>
                    </>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AccountActions />
    </div>
  );
}
