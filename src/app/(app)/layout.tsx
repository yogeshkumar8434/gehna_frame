import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";
import { requireSession } from "@/lib/auth/session";
import { findPlan, loadBillingConfig } from "@/lib/billing/config";
import { getBalance } from "@/lib/billing/credits";
import { isPremiumStatus } from "@/lib/billing/premium";
import { currentSubscription } from "@/lib/billing/service";

/** Signed-in area: dashboard, studio, photos, plans and account share one frame. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellLoading />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

/** Server-side session check (the proxy's cookie check is only optimistic). */
async function Shell({ children }: { children: ReactNode }) {
  const { user } = await requireSession("/dashboard");
  // Credits and plan only decorate the frame; never block the page on them.
  const [balance, subscription] = await Promise.all([
    getBalance(user.id).catch(() => null),
    currentSubscription(user.id).catch(() => null),
  ]);
  const premium = isPremiumStatus(subscription?.status);
  const planName = subscription ? (findPlan(loadBillingConfig(), subscription.planId)?.name ?? null) : null;

  return (
    <AppShell user={{ name: user.name, email: user.email, image: user.image ?? null }} balance={balance} premium={premium} planName={planName}>
      {children}
    </AppShell>
  );
}

function ShellLoading() {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-ivory" role="status">
      <span className="eyebrow text-ink-muted">Opening your studio…</span>
    </div>
  );
}
