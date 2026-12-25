import { Suspense } from "react";
import { Badge, FilterBar, Mono, PageHeader, Pager, PhotoThumb, Table, UserLink, adminDateTime, hrefWith, one, statusTone, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { listGenerations } from "@/lib/admin/lists";

export const metadata = { title: "Photos" };

export default function PhotosPage({ searchParams }: PageProps<"/admin/photos">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Photos searchParams={searchParams} />
    </Suspense>
  );
}

const STATUSES: [string, string][] = [
  ["", "Any status"],
  ["succeeded", "Succeeded"],
  ["failed", "Failed"],
  ["rejected", "Rejected upload"],
  ["processing", "Processing"],
  ["cancelled", "Cancelled"],
];

async function Photos({ searchParams }: { searchParams: PageProps<"/admin/photos">["searchParams"] }) {
  await requireAdmin("/admin/photos");
  const sp = await searchParams;
  const params = { q: one(sp.q), status: one(sp.status), page: one(sp.page) };
  const list = await listGenerations({ ...params, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Photos" total={list.total}>
        <FilterBar q={params.q} placeholder="Customer email or photo id" selects={[{ name: "status", label: "Status", value: params.status, options: STATUSES }]} />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">Open a photo to see the customer&rsquo;s upload next to the result. These are private: every full-size view is recorded in the audit log.</p>
      <Table head={["Photo", "Customer", "Style", "Jewellery", "Status", "Time", "Photo id", "Created"]} empty="No photos match." minWidth={1040}>
        {list.rows.map((g) => {
          const uid = g.userId.toHexString();
          const total = g.metadata?.timingsMs ? Object.values(g.metadata.timingsMs).reduce((a, b) => Math.max(a, b), 0) : 0;
          return (
            <tr key={g._id.toHexString()}>
              <td className={td}>
                <PhotoThumb id={g._id.toHexString()} hasImage={!!g.generatedImageKey} />
              </td>
              <td className={td}>
                <UserLink id={uid} user={list.users.get(uid)} />
              </td>
              <td className={`${td} capitalize`}>
                {g.input?.style ?? "—"}
                <span className="block text-xs text-ink-muted">{g.input?.format ?? ""}</span>
              </td>
              <td className={`${td} capitalize`}>{g.jewelleryType ?? "—"}</td>
              <td className={td}>
                <Badge tone={statusTone(g.status)}>{g.status}</Badge>
                {g.error ? <span className="mt-1 block max-w-56 text-xs text-[#9b2c2c]">{g.error.code}</span> : null}
              </td>
              <td className={`${td} tabular-nums text-ink-muted`}>{total ? `${(total / 1000).toFixed(1)} s` : "—"}</td>
              <td className={td}>
                <Mono>{g._id.toHexString()}</Mono>
              </td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(g.createdAt)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/photos", params, { page: String(p) })} />
    </section>
  );
}
