import NextLink from "next/link";
import { Suspense } from "react";
import { Badge, FilterBar, Mono, PageHeader, Pager, Table, UserLink, adminDateTime, hrefWith, inr, one, statusTone, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { listPayments } from "@/lib/admin/lists";

export const metadata = { title: "Payments" };

export default function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Payments searchParams={searchParams} />
    </Suspense>
  );
}

async function Payments({ searchParams }: { searchParams: PageProps<"/admin/payments">["searchParams"] }) {
  await requireAdmin("/admin/payments");
  const sp = await searchParams;
  const params = { q: one(sp.q), status: one(sp.status), kind: one(sp.kind), page: one(sp.page) };
  const list = await listPayments({ ...params, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Payments" total={list.total}>
        <FilterBar
          q={params.q}
          placeholder="Customer email, pay_/order_/sub_ id"
          selects={[
            { name: "status", label: "Status", value: params.status, options: [["", "Any status"], ["paid", "Paid"], ["created", "Not completed"], ["failed", "Failed"]] },
            { name: "kind", label: "Type", value: params.kind, options: [["", "Any type"], ["topup", "Packs & top-ups"], ["subscription", "Plans"]] },
          ]}
        />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">
        Every checkout we started. &ldquo;Not completed&rdquo; means the customer opened Razorpay but didn&rsquo;t pay (or the payment is still being confirmed). Monthly plan renewals appear under Invoices.
      </p>
      <Table head={["Customer", "What", "Amount", "Credits", "Status", "Razorpay ids", "Created"]} empty="No payments match." minWidth={960}>
        {list.rows.map((p) => {
          const uid = p.userId.toHexString();
          return (
            <tr key={p._id.toHexString()}>
              <td className={td}>
                <UserLink id={uid} user={list.users.get(uid)} />
              </td>
              <td className={td}>{p.kind === "subscription" ? `Plan · ${p.planId ?? "?"}` : p.pack === "trial" ? "Trial pack" : p.pack === "plan" ? `Pack · ${p.planId ?? "?"}` : "Top-up"}</td>
              <td className={`${td} tabular-nums`}>{inr(p.amountPaise)}</td>
              <td className={`${td} tabular-nums`}>{p.credits}</td>
              <td className={td}>
                <Badge tone={statusTone(p.status)}>{p.status === "created" ? "not completed" : p.status}</Badge>
              </td>
              <td className={`${td} space-y-0.5`}>
                {p.razorpayPaymentId ? (
                  <NextLink href={`/admin/invoices?q=${p.razorpayPaymentId}`} className="block hover:underline">
                    <Mono>{p.razorpayPaymentId}</Mono>
                  </NextLink>
                ) : null}
                {p.razorpayOrderId ? <Mono>{p.razorpayOrderId}</Mono> : null}
                {p.razorpaySubscriptionId ? <Mono>{p.razorpaySubscriptionId}</Mono> : null}
              </td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(p.createdAt)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/payments", params, { page: String(p) })} />
    </section>
  );
}
