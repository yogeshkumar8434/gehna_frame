import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BlockForm, CreditsForm } from "@/components/admin/AdminForms";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { getUserForAdmin } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata = { title: "User" };

export default function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <UserDetail params={params} />
    </Suspense>
  );
}

const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-obsidian/10 bg-white p-5 sm:p-6">
      <h2 className="eyebrow text-ink-muted">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

async function UserDetail({ params }: { params: PageProps<"/admin/users/[id]">["params"] }) {
  const { id } = await params;
  const admin = await requireAdmin(`/admin/users/${id}`);
  const detail = await getUserForAdmin(id);
  if (!detail) notFound();
  const { user, balance, ledger, subscription, generations, audit, isAdmin } = detail;
  const self = user._id.toHexString() === admin.id;

  return (
    <div className="space-y-6">
      <NextLink href="/admin" className="text-sm text-ink-muted hover:text-obsidian">
        ← All users
      </NextLink>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl break-all text-obsidian">{user.email}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {user.name || "No name"} · joined {dateTime.format(user.createdAt)} · {user.emailVerified ? "verified" : "unverified"}
            {isAdmin ? " · admin" : ""} · id {id}
          </p>
        </div>
        <p className="font-display text-4xl text-obsidian">
          {balance} <span className="font-sans text-sm text-ink-muted">credits</span>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Credits">
          <CreditsForm userId={id} />
        </Panel>
        <Panel title="Access">
          {self || isAdmin ? (
            <p className="text-sm text-ink-muted">Admins can&apos;t be blocked here. Remove the email from ADMIN_EMAILS first.</p>
          ) : (
            <BlockForm userId={id} blocked={!!user.banned} banReason={user.banReason} />
          )}
        </Panel>
      </div>

      <Panel title="Plan">
        {subscription ? (
          <p className="text-sm">
            <span className="font-medium capitalize">{subscription.planId}</span> · {subscription.status} · {subscription.creditsPerMonth} credits/month ·{" "}
            ₹{(subscription.amountPaise / 100).toLocaleString("en-IN")}/month
            {subscription.currentEnd ? ` · period ends ${dateTime.format(subscription.currentEnd)}` : ""}
            {subscription.cancelAtPeriodEnd ? " · cancelling" : ""}
            <span className="block text-xs text-ink-muted">Razorpay: {subscription.razorpaySubscriptionId}</span>
          </p>
        ) : (
          <p className="text-sm text-ink-muted">No plan.</p>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Credit history">
          {ledger.length === 0 ? (
            <p className="text-sm text-ink-muted">No activity.</p>
          ) : (
            <ul className="divide-y divide-obsidian/10 text-sm">
              {ledger.map((entry) => (
                <li key={entry._id.toHexString()} className="flex justify-between gap-3 py-2">
                  <span>
                    <span className="capitalize">{entry.reason}</span>
                    {entry.note ? <span className="text-ink-muted"> · {entry.note}</span> : null}
                    <span className="block text-xs text-ink-muted">{dateTime.format(entry.createdAt)}</span>
                  </span>
                  <span className="text-right tabular-nums">
                    {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                    <span className="block text-xs text-ink-muted">→ {entry.balanceAfter}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent photos">
          {generations.length === 0 ? (
            <p className="text-sm text-ink-muted">No photos yet.</p>
          ) : (
            <ul className="divide-y divide-obsidian/10 text-sm">
              {generations.map((run) => (
                <li key={run.id} className="py-2">
                  <span className="capitalize">{run.jewelleryType ?? "Jewellery"}</span>
                  <span className="text-ink-muted">
                    {" "}
                    · {run.status}
                    {run.style ? ` · ${run.style.replace(/_/g, " ")}` : ""}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {dateTime.format(run.createdAt)}
                    {run.error ? ` · ${run.error}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Admin activity">
        {audit.length === 0 ? (
          <p className="text-sm text-ink-muted">No admin actions on this user.</p>
        ) : (
          <ul className="divide-y divide-obsidian/10 text-sm">
            {audit.map((entry) => (
              <li key={entry._id.toHexString()} className="py-2">
                <span className="font-medium">{entry.action.replace("_", " ")}</span>
                <span className="text-ink-muted"> by {entry.actorEmail} · {dateTime.format(entry.createdAt)}</span>
                {Object.keys(entry.details).length ? (
                  <span className="block text-xs text-ink-muted">{JSON.stringify(entry.details)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
