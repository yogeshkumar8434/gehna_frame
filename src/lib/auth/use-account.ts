"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { isPremiumStatus } from "@/lib/billing/premium";

export type AccountState =
  /** Session not known yet: render a placeholder, never "Sign in" (avoids a flash). */
  | { status: "loading" }
  | { status: "signed-out" }
  | {
      status: "signed-in";
      name: string;
      email: string;
      image: string | null;
      /** null until the plan has loaded. */
      premium: boolean | null;
      planName: string | null;
    };

type Plan = { premium: boolean; planName: string | null };

// One request per user per page load, shared by every component that asks.
const planRequests = new Map<string, Promise<Plan>>();

function loadPlan(userId: string): Promise<Plan> {
  let request = planRequests.get(userId);
  if (!request) {
    request = fetch("/api/billing/summary", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((summary: { subscription?: { status?: string; planName?: string } | null } | null) => ({
        premium: isPremiumStatus(summary?.subscription?.status),
        planName: summary?.subscription?.planName ?? null,
      }))
      .catch(() => ({ premium: false, planName: null }));
    planRequests.set(userId, request);
  }
  return request;
}

/** The signed-in user (from the Better Auth session) plus their plan status. */
export function useAccount(): AccountState {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id ?? null;
  const [plan, setPlan] = useState<{ userId: string; value: Plan } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    void loadPlan(userId).then((value) => {
      if (alive) setPlan({ userId, value });
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  if (isPending && !session) return { status: "loading" };
  if (!session) return { status: "signed-out" };
  const known = plan && plan.userId === session.user.id ? plan.value : null;
  return {
    status: "signed-in",
    name: session.user.name || session.user.email,
    email: session.user.email,
    image: session.user.image ?? null,
    premium: known ? known.premium : null,
    planName: known?.planName ?? null,
  };
}
