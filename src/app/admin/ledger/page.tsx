import { Suspense } from "react";
import { FilterBar, Mono, PageHeader, Pager, Table, UserLink, adminDateTime, hrefWith, one, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { LEDGER_REASONS, listLedger } from "@/lib/admin/lists";

export const metadata = { title: "Credit ledger" };

export default function LedgerPage({ searchParams }: PageProps<"/admin/ledger">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Ledger searchParams={searchParams} />
    </Suspense>
  );
}

const LABEL: Record<string, string> = {
  grant: "Bonus",
  purchase: "Purchase",
  subscription: "Monthly plan",
  generation: "Photo created",
  refund: "Refund",
  adjustment: "Admin adjustment",
};

async function Ledger({ searchParams }: { searchParams: PageProps<"/admin/ledger">["searchParams"] }) {
  await requireAdmin("/admin/ledger");
  const sp = await searchParams;
  const params = { q: one(sp.q), reason: one(sp.reason), page: one(sp.page) };
  const list = await listLedger({ ...params, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Credit ledger" total={list.total}>
        <FilterBar
          q={params.q}
          placeholder="Customer email or pay_ id"
          selects={[{ name: "reason", label: "Reason", value: params.reason, options: [["", "Any reason"], ...LEDGER_REASONS.map((r): [string, string] => [r, LABEL[r] ?? r])] }]}
        />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">Every credit added or spent, newest first. This is the source of truth for balances.</p>
      <Table head={["Customer", "Change", "Reason", "Note", "Reference", "When"]} empty="No entries match." minWidth={900}>
        {list.rows.map((e) => {
          const uid = e.userId.toHexString();
          return (
            <tr key={e._id.toHexString()}>
              <td className={td}>
                <UserLink id={uid} user={list.users.get(uid)} />
              </td>
              <td className={`${td} font-medium tabular-nums ${e.amount > 0 ? "text-[#2f5d3a]" : "text-obsidian"}`}>
                {e.amount > 0 ? "+" : ""}
                {e.amount}
              </td>
              <td className={td}>{LABEL[e.reason] ?? e.reason}</td>
              <td className={`${td} max-w-64 text-ink-muted`}>{e.note ?? ""}</td>
              <td className={td}>
                <Mono>{e.externalRef ?? e.generationId?.toHexString() ?? ""}</Mono>
              </td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(e.createdAt)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/ledger", params, { page: String(p) })} />
    </section>
  );
}
