import NextLink from "next/link";
import { Suspense } from "react";
import { FilterBar, Mono, PageHeader, Pager, Table, UserLink, adminDateTime, hrefWith, inr, one, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { listInvoices } from "@/lib/admin/lists";

export const metadata = { title: "Invoices" };

export default function InvoicesPage({ searchParams }: PageProps<"/admin/invoices">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Invoices searchParams={searchParams} />
    </Suspense>
  );
}

const KIND = { trial: "Trial pack", topup: "Credit pack / top-up", subscription: "Monthly plan" } as const;

async function Invoices({ searchParams }: { searchParams: PageProps<"/admin/invoices">["searchParams"] }) {
  await requireAdmin("/admin/invoices");
  const sp = await searchParams;
  const params = { q: one(sp.q), page: one(sp.page) };
  const list = await listInvoices({ q: params.q, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Invoices" total={list.total}>
        <FilterBar q={params.q} placeholder="GF/2026-27/00001, email, name or pay_ id" />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">One invoice per successful payment, including monthly plan renewals. Customers download theirs from Plans &amp; credits.</p>
      <Table head={["Invoice", "Customer", "Item", "Amount", "Method", "Payment id", "Paid"]} empty="No invoices match." minWidth={980}>
        {list.rows.map((inv) => {
          const uid = inv.userId.toHexString();
          return (
            <tr key={inv._id.toHexString()}>
              <td className={td}>
                <NextLink href={`/invoices/${inv._id.toHexString()}`} prefetch={false} className="font-medium whitespace-nowrap underline decoration-champagne underline-offset-4">
                  {inv.number}
                </NextLink>
              </td>
              <td className={td}>
                <UserLink id={uid} user={{ email: inv.customer.email || uid }} />
                <span className="block text-xs text-ink-muted">{inv.customer.name || "No name"}</span>
              </td>
              <td className={td}>
                {inv.description}
                <span className="block text-xs text-ink-muted">{KIND[inv.kind]}</span>
              </td>
              <td className={`${td} tabular-nums`}>{inr(inv.amountPaise)}</td>
              <td className={td}>{inv.paymentMethod ?? "—"}</td>
              <td className={td}>
                <Mono>{inv.razorpayPaymentId}</Mono>
              </td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(inv.paidAt)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/invoices", params, { page: String(p) })} />
    </section>
  );
}
