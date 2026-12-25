import { Suspense } from "react";
import { AUDIT_LABEL, FilterBar, PageHeader, Pager, Table, UserLink, adminDateTime, auditDetails, hrefWith, one, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { listAudit } from "@/lib/admin/lists";

export const metadata = { title: "Audit log" };

export default function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Audit searchParams={searchParams} />
    </Suspense>
  );
}

async function Audit({ searchParams }: { searchParams: PageProps<"/admin/audit">["searchParams"] }) {
  await requireAdmin("/admin/audit");
  const sp = await searchParams;
  const params = { action: one(sp.action), page: one(sp.page) };
  const list = await listAudit({ ...params, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Audit log" total={list.total}>
        <FilterBar
          search={false}
          placeholder=""
          selects={[{ name: "action", label: "Action", value: params.action, options: [["", "Every action"], ...Object.entries(AUDIT_LABEL)] }]}
        />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">Every change an admin made and every customer photo they opened, and who did it.</p>
      <Table head={["When", "Admin", "Action", "Customer", "Details"]} empty="No admin actions yet.">
        {list.rows.map((a) => {
          const uid = a.targetUserId?.toHexString();
          return (
            <tr key={a._id.toHexString()}>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(a.createdAt)}</td>
              <td className={td}>{a.actorEmail}</td>
              <td className={td}>{AUDIT_LABEL[a.action] ?? a.action}</td>
              <td className={td}>{uid ? <UserLink id={uid} user={list.users.get(uid)} /> : "—"}</td>
              <td className={`${td} max-w-80 text-ink-muted`}>{auditDetails(a.details)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/audit", params, { page: String(p) })} />
    </section>
  );
}
