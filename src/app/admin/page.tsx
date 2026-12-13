import NextLink from "next/link";
import { Suspense } from "react";
import { Badge, adminDateTime, inr, statusTone, td, Table, UserLink } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { adminStats } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { ensureAdminIndexes, listMessages, listPayments } from "@/lib/admin/lists";

export const metadata = { title: "Overview" };

export default function AdminHome() {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Overview />
    </Suspense>
  );
}

function Tile({ label, value, href, alert }: { label: string; value: string; href?: string; alert?: boolean }) {
  const body = (
    <>
      <p className="eyebrow text-[0.6rem] text-ink-muted">{label}</p>
      <p className={`mt-2 font-display text-3xl tabular-nums ${alert ? "text-[#9b2c2c]" : "text-obsidian"}`}>{value}</p>
    </>
  );
  return href ? (
    <NextLink href={href} className="block bg-white p-4 hover:bg-cream/60">
      {body}
    </NextLink>
  ) : (
    <div className="bg-white p-4">{body}</div>
  );
}

async function Overview() {
  await requireAdmin("/admin");
  void ensureAdminIndexes();
  const [stats, recentPayments, newMessages] = await Promise.all([
    adminStats(),
    listPayments({ status: "paid", page: 1 }),
    listMessages({ status: "new", page: 1 }),
  ]);
  const n = (v: number) => v.toLocaleString("en-IN");

  return (
    <div className="space-y-10">
      <section aria-labelledby="revenue-heading">
        <h1 id="revenue-heading" className="font-display text-3xl text-obsidian">
          Overview
        </h1>
        <div className="mt-5 grid grid-cols-2 gap-px border border-obsidian/10 bg-obsidian/10 sm:grid-cols-4">
          <Tile label="Revenue today" value={inr(stats.revenueTodayPaise)} href="/admin/invoices" />
          <Tile label="Revenue (30 days)" value={inr(stats.revenue30dPaise)} href="/admin/invoices" />
          <Tile label="Revenue (all time)" value={inr(stats.revenueTotalPaise)} href="/admin/invoices" />
          <Tile label="Paid orders (30 d)" value={n(stats.paidInvoices30d)} href="/admin/payments?status=paid" />
          <Tile label="Users" value={n(stats.users)} href="/admin/users" />
          <Tile label="New users today" value={n(stats.newUsersToday)} href="/admin/users" />
          <Tile label="New users (7 d)" value={n(stats.newUsers7d)} href="/admin/users" />
          <Tile label="Unverified" value={n(stats.unverified)} href="/admin/users?filter=unverified" />
          <Tile label="Active plans" value={n(stats.activePlans)} href="/admin/subscriptions?status=active" />
          <Tile label="Paid credits (30 d)" value={n(stats.paidCredits30d)} href="/admin/ledger" />
          <Tile label="Photos (24 h)" value={n(stats.generations24h)} href="/admin/photos" />
          <Tile label="Photos (all)" value={n(stats.generationsTotal)} href="/admin/photos" />
          <Tile label="Failed photos (24 h)" value={n(stats.failedGenerations24h)} href="/admin/photos?status=failed" alert={stats.failedGenerations24h > 0} />
          <Tile label="Unfinished checkouts (24 h)" value={n(stats.pendingPayments24h)} href="/admin/payments?status=created" />
          <Tile label="Blocked users" value={n(stats.blocked)} href="/admin/users?filter=blocked" />
          <Tile label="New messages" value={n(stats.newMessages)} href="/admin/messages?status=new" alert={stats.newMessages > 0} />
        </div>
      </section>

      <section aria-labelledby="recent-payments">
        <div className="flex items-end justify-between">
          <h2 id="recent-payments" className="font-display text-2xl text-obsidian">
            Latest payments
          </h2>
          <NextLink href="/admin/payments" className="text-sm underline decoration-champagne underline-offset-4">
            All payments
          </NextLink>
        </div>
        <Table head={["Customer", "What", "Amount", "Status", "When"]} empty="No payments yet.">
          {recentPayments.rows.slice(0, 8).map((p) => (
            <tr key={p._id.toHexString()}>
              <td className={td}>
                <UserLink id={p.userId.toHexString()} user={recentPayments.users.get(p.userId.toHexString())} />
              </td>
              <td className={td}>{p.kind === "subscription" ? `Plan · ${p.planId ?? ""}` : p.pack === "trial" ? "Trial pack" : p.pack === "plan" ? `Pack · ${p.planId ?? "?"}` : "Top-up"}</td>
              <td className={`${td} tabular-nums`}>{inr(p.amountPaise)}</td>
              <td className={td}>
                <Badge tone={statusTone(p.status)}>{p.status}</Badge>
              </td>
              <td className={`${td} text-ink-muted`}>{adminDateTime.format(p.updatedAt ?? p.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </section>

      <section aria-labelledby="new-messages">
        <div className="flex items-end justify-between">
          <h2 id="new-messages" className="font-display text-2xl text-obsidian">
            Messages waiting for a reply
          </h2>
          <NextLink href="/admin/messages?status=new" className="text-sm underline decoration-champagne underline-offset-4">
            All messages
          </NextLink>
        </div>
        <Table head={["From", "Topic", "Message", "Received"]} empty="No new messages. All caught up.">
          {newMessages.rows.slice(0, 6).map((m) => (
            <tr key={m._id.toHexString()}>
              <td className={td}>
                <span className="font-medium">{m.name}</span>
                <span className="block text-xs text-ink-muted">{m.email}</span>
              </td>
              <td className={td}>{m.topic}</td>
              <td className={`${td} max-w-md`}>
                <NextLink href={`/admin/messages/${m._id.toHexString()}`} className="line-clamp-2 hover:underline">
                  {m.message}
                </NextLink>
              </td>
              <td className={`${td} text-ink-muted`}>{adminDateTime.format(m.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </section>
    </div>
  );
}
