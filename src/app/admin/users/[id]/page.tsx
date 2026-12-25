import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { BlockForm, CancelPlanButton, CreditsForm, RecoverPaymentsButton, SignOutButton, VerifyEmailButton } from "@/components/admin/AdminForms";
import {
  AUDIT_LABEL,
  Badge,
  Mono,
  Pager,
  PhotoThumb,
  Table,
  adminDate,
  adminDateTime,
  auditDetails,
  hrefWith,
  inr,
  one,
  statusTone,
  td,
} from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { getUserForAdmin } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { listAudit, listGenerations, listInvoices, listLedger, listMessages, listPayments, sessionSummary } from "@/lib/admin/lists";

export const metadata = { title: "Customer" };

export default function AdminUserPage({ params, searchParams }: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <UserDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-obsidian/10 bg-white p-5 sm:p-6">
      <h2 className="eyebrow text-ink-muted">{title}</h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

const TABS = ["credits", "photos", "payments", "invoices", "messages", "activity"] as const;
type Tab = (typeof TABS)[number];

async function UserDetail({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/users/[id]">["params"];
  searchParams: PageProps<"/admin/users/[id]">["searchParams"];
}) {
  const { id } = await params;
  const admin = await requireAdmin(`/admin/users/${id}`);
  const [detail, sp, sessions] = await Promise.all([getUserForAdmin(id), searchParams, sessionSummary(id)]);
  if (!detail) notFound();
  const { user, balance, subscription, isAdmin, counts } = detail;
  const self = user._id.toHexString() === admin.id;
  const tab: Tab = TABS.includes(one(sp.tab) as Tab) ? (one(sp.tab) as Tab) : "credits";
  const page = Number(one(sp.page)) || 1;
  const base = `/admin/users/${id}`;
  const planLive = subscription && ["active", "authenticated", "pending"].includes(subscription.status) && !subscription.cancelAtPeriodEnd;

  const tabLabels: Record<Tab, string> = {
    credits: "Credit history",
    photos: `Photos (${counts.photos})`,
    payments: `Payments (${counts.payments})`,
    invoices: `Invoices (${counts.invoices})`,
    messages: `Messages (${counts.messages})`,
    activity: "Admin activity",
  };

  return (
    <div className="space-y-6">
      <NextLink href="/admin/users" className="text-sm text-ink-muted hover:text-obsidian">
        ← All users
      </NextLink>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl break-all text-obsidian">{user.email}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {user.name || "No name"} · joined {adminDateTime.format(user.createdAt)} · id {id}
          </p>
          <p className="mt-2 flex flex-wrap gap-1">
            {user.banned ? <Badge tone="bad">Blocked</Badge> : <Badge tone="good">Active</Badge>}
            {user.emailVerified ? <Badge tone="good">Email verified</Badge> : <Badge tone="warn">Email not verified</Badge>}
            {isAdmin ? <Badge tone="muted">Admin</Badge> : null}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-px border border-obsidian/10 bg-obsidian/10 text-right">
          {[
            ["Credits", String(balance)],
            ["Spent", inr(counts.spentPaise)],
            ["Photos", `${counts.photos}${counts.failedPhotos ? ` (${counts.failedPhotos} failed)` : ""}`],
          ].map(([label, value]) => (
            <div key={label} className="bg-white px-4 py-3">
              <p className="eyebrow text-[0.6rem] text-ink-muted">{label}</p>
              <p className="mt-1 font-display text-2xl text-obsidian tabular-nums">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Credits">
          <CreditsForm userId={id} />
          <RecoverPaymentsButton userId={id} />
        </Panel>
        <Panel title="Access">
          {self || isAdmin ? (
            <p className="text-sm text-ink-muted">Admins can&apos;t be blocked here. Remove the email from ADMIN_EMAILS first.</p>
          ) : (
            <BlockForm userId={id} blocked={!!user.banned} banReason={user.banReason} />
          )}
          <p className="text-sm text-ink-muted">
            {sessions.active} active sign-in{sessions.active === 1 ? "" : "s"}
            {sessions.lastActive ? ` · last seen ${adminDateTime.format(sessions.lastActive)}` : ""}
          </p>
          {self ? null : <SignOutButton userId={id} />}
          {user.emailVerified ? null : <VerifyEmailButton userId={id} />}
        </Panel>
        <Panel title="Plan">
          {subscription ? (
            <>
              <p className="text-sm">
                <span className="font-medium capitalize">{subscription.planId}</span> · {inr(subscription.amountPaise)}/month · {subscription.creditsPerMonth} credits
              </p>
              <p className="flex flex-wrap gap-1">
                <Badge tone={statusTone(subscription.status)}>{subscription.status}</Badge>
                {subscription.cancelAtPeriodEnd ? <Badge tone="muted">ends at period end</Badge> : null}
              </p>
              {subscription.currentEnd ? <p className="text-sm text-ink-muted">Paid until {adminDate.format(subscription.currentEnd)}</p> : null}
              <Mono>{subscription.razorpaySubscriptionId}</Mono>
              {planLive ? <CancelPlanButton userId={id} /> : null}
            </>
          ) : (
            <p className="text-sm text-ink-muted">No plan.</p>
          )}
        </Panel>
      </div>

      <nav aria-label="Customer history" className="flex gap-1 overflow-x-auto border-b border-obsidian/10">
        {TABS.map((t) => (
          <NextLink
            key={t}
            href={hrefWith(base, {}, { tab: t === "credits" ? undefined : t })}
            aria-current={tab === t ? "page" : undefined}
            scroll={false}
            className={`shrink-0 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap ${tab === t ? "border-obsidian font-medium text-obsidian" : "border-transparent text-ink-muted hover:text-obsidian"}`}
          >
            {tabLabels[t]}
          </NextLink>
        ))}
      </nav>

      <Suspense key={`${tab}-${page}`} fallback={<FormSkeleton rows={3} />}>
        <TabContent tab={tab} userId={id} email={user.email} page={page} base={base} />
      </Suspense>
    </div>
  );
}

const LEDGER_LABEL: Record<string, string> = {
  grant: "Bonus",
  purchase: "Purchase",
  subscription: "Monthly plan",
  generation: "Photo created",
  refund: "Refund",
  adjustment: "Admin adjustment",
};

async function TabContent({ tab, userId, email, page, base }: { tab: Tab; userId: string; email: string; page: number; base: string }) {
  const href = (p: number) => hrefWith(base, { tab: tab === "credits" ? undefined : tab }, { page: String(p) });

  if (tab === "photos") {
    const list = await listGenerations({ userId, page });
    return (
      <>
        <Table head={["Photo", "Created", "Style", "Jewellery", "Status", "Photo id"]} empty="No photos yet.">
          {list.rows.map((g) => (
            <tr key={g._id.toHexString()}>
              <td className={td}>
                <PhotoThumb id={g._id.toHexString()} hasImage={!!g.generatedImageKey} />
              </td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(g.createdAt)}</td>
              <td className={`${td} capitalize`}>
                {g.input?.style ?? "—"} <span className="text-xs text-ink-muted">{g.input?.format ?? ""}</span>
              </td>
              <td className={`${td} capitalize`}>{g.jewelleryType ?? "—"}</td>
              <td className={td}>
                <Badge tone={statusTone(g.status)}>{g.status}</Badge>
                {g.error ? <span className="ml-2 text-xs text-[#9b2c2c]">{g.error.code}</span> : null}
              </td>
              <td className={td}>
                <Mono>{g._id.toHexString()}</Mono>
              </td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pages={list.pages} total={list.total} href={href} />
      </>
    );
  }

  if (tab === "payments") {
    const list = await listPayments({ userId, page });
    return (
      <>
        <Table head={["Created", "What", "Amount", "Credits", "Status", "Razorpay ids"]} empty="No payments yet.">
          {list.rows.map((p) => (
            <tr key={p._id.toHexString()}>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(p.createdAt)}</td>
              <td className={td}>{p.kind === "subscription" ? `Plan · ${p.planId ?? "?"}` : p.pack === "trial" ? "Trial pack" : p.pack === "plan" ? `Pack · ${p.planId ?? "?"}` : "Top-up"}</td>
              <td className={`${td} tabular-nums`}>{inr(p.amountPaise)}</td>
              <td className={`${td} tabular-nums`}>{p.credits}</td>
              <td className={td}>
                <Badge tone={statusTone(p.status)}>{p.status === "created" ? "not completed" : p.status}</Badge>
              </td>
              <td className={`${td} space-y-0.5`}>
                {[p.razorpayPaymentId, p.razorpayOrderId, p.razorpaySubscriptionId].filter(Boolean).map((ref) => (
                  <Mono key={ref}>{ref}</Mono>
                ))}
              </td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pages={list.pages} total={list.total} href={href} />
      </>
    );
  }

  if (tab === "invoices") {
    const list = await listInvoices({ userId, page });
    return (
      <>
        <Table head={["Invoice", "Item", "Amount", "Method", "Paid"]} empty="No invoices yet.">
          {list.rows.map((inv) => (
            <tr key={inv._id.toHexString()}>
              <td className={td}>
                <NextLink href={`/invoices/${inv._id.toHexString()}`} prefetch={false} className="font-medium underline decoration-champagne underline-offset-4">
                  {inv.number}
                </NextLink>
              </td>
              <td className={td}>{inv.description}</td>
              <td className={`${td} tabular-nums`}>{inr(inv.amountPaise)}</td>
              <td className={td}>{inv.paymentMethod ?? "—"}</td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(inv.paidAt)}</td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pages={list.pages} total={list.total} href={href} />
      </>
    );
  }

  if (tab === "messages") {
    const list = await listMessages({ email, page });
    return (
      <>
        <Table head={["Received", "Topic", "Message", "Status"]} empty="No messages from this email.">
          {list.rows.map((m) => (
            <tr key={m._id.toHexString()}>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(m.createdAt)}</td>
              <td className={td}>{m.topic}</td>
              <td className={`${td} max-w-md`}>
                <NextLink href={`/admin/messages/${m._id.toHexString()}`} className="line-clamp-2 hover:underline">
                  {m.message}
                </NextLink>
              </td>
              <td className={td}>
                <Badge tone={m.status === "handled" ? "good" : "warn"}>{m.status === "handled" ? "handled" : "new"}</Badge>
              </td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pages={list.pages} total={list.total} href={href} />
      </>
    );
  }

  if (tab === "activity") {
    const list = await listAudit({ userId, page });
    return (
      <>
        <Table head={["When", "Admin", "Action", "Details"]} empty="No admin actions on this customer.">
          {list.rows.map((a) => (
            <tr key={a._id.toHexString()}>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(a.createdAt)}</td>
              <td className={td}>{a.actorEmail}</td>
              <td className={td}>{AUDIT_LABEL[a.action] ?? a.action}</td>
              <td className={`${td} text-ink-muted`}>{auditDetails(a.details)}</td>
            </tr>
          ))}
        </Table>
        <Pager page={list.page} pages={list.pages} total={list.total} href={href} />
      </>
    );
  }

  const list = await listLedger({ userId, page });
  return (
    <>
      <Table head={["When", "Change", "Reason", "Note", "Reference"]} empty="No credit activity.">
        {list.rows.map((e) => (
          <tr key={e._id.toHexString()}>
            <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(e.createdAt)}</td>
            <td className={`${td} font-medium tabular-nums ${e.amount > 0 ? "text-[#2f5d3a]" : ""}`}>
              {e.amount > 0 ? "+" : ""}
              {e.amount}
            </td>
            <td className={td}>{LEDGER_LABEL[e.reason] ?? e.reason}</td>
            <td className={`${td} text-ink-muted`}>{e.note ?? ""}</td>
            <td className={td}>
              <Mono>{e.externalRef ?? e.generationId?.toHexString() ?? ""}</Mono>
            </td>
          </tr>
        ))}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={href} />
    </>
  );
}
