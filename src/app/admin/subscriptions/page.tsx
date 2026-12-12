import { Suspense } from "react";
import { Badge, FilterBar, Mono, PageHeader, Pager, Table, UserLink, adminDate, adminDateTime, hrefWith, inr, one, statusTone, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { SUB_STATUSES, listSubscriptions } from "@/lib/admin/lists";

export const metadata = { title: "Plans" };

export default function SubscriptionsPage({ searchParams }: PageProps<"/admin/subscriptions">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Subscriptions searchParams={searchParams} />
    </Suspense>
  );
}

async function Subscriptions({ searchParams }: { searchParams: PageProps<"/admin/subscriptions">["searchParams"] }) {
  await requireAdmin("/admin/subscriptions");
  const sp = await searchParams;
  const params = { q: one(sp.q), status: one(sp.status), page: one(sp.page) };
  const list = await listSubscriptions({ ...params, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Monthly plans" total={list.total}>
        <FilterBar
          q={params.q}
          placeholder="Customer email or sub_ id"
          selects={[{ name: "status", label: "Status", value: params.status, options: [["", "Any status"], ...SUB_STATUSES.map((s): [string, string] => [s, s])] }]}
        />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">To cancel a customer&rsquo;s plan, open the customer and use &ldquo;Cancel plan&rdquo;.</p>
      <Table head={["Customer", "Plan", "Price", "Status", "Paid until", "Subscription id", "Started"]} empty="No plans match." minWidth={900}>
        {list.rows.map((s) => {
          const uid = s.userId.toHexString();
          return (
            <tr key={s._id.toHexString()}>
              <td className={td}>
                <UserLink id={uid} user={list.users.get(uid)} />
              </td>
              <td className={`${td} capitalize`}>
                {s.planId}
                <span className="block text-xs text-ink-muted normal-case">{s.creditsPerMonth} credits / month</span>
              </td>
              <td className={`${td} tabular-nums`}>{inr(s.amountPaise)}</td>
              <td className={`${td} space-x-1`}>
                <Badge tone={statusTone(s.status)}>{s.status}</Badge>
                {s.cancelAtPeriodEnd ? <Badge tone="muted">ends at period end</Badge> : null}
              </td>
              <td className={`${td} text-ink-muted`}>{s.currentEnd ? adminDate.format(s.currentEnd) : "—"}</td>
              <td className={td}>
                <Mono>{s.razorpaySubscriptionId}</Mono>
              </td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(s.createdAt)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/subscriptions", params, { page: String(p) })} />
    </section>
  );
}
