import { Suspense } from "react";
import { Badge, FilterBar, PageHeader, Pager, Table, UserLink, adminDate, hrefWith, one, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { listUsersForAdmin, type UserFilter } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";
import { shopSummaries } from "@/lib/profile/service";
import { stateName } from "@/lib/profile/states";

export const metadata = { title: "Users" };

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Users searchParams={searchParams} />
    </Suspense>
  );
}

const FILTERS: UserFilter[] = ["all", "blocked", "unverified", "admins"];

async function Users({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  await requireAdmin("/admin/users");
  const sp = await searchParams;
  const params = { q: one(sp.q), filter: one(sp.filter), page: one(sp.page) };
  const filter = FILTERS.includes(params.filter as UserFilter) ? (params.filter as UserFilter) : "all";
  const list = await listUsersForAdmin({ query: params.q ?? "", filter, page: Number(params.page) || 1 });
  const shops = await shopSummaries(list.rows.map((row) => row.id)).catch(() => new Map<string, { shopName: string; state: string }>());

  return (
    <section>
      <PageHeader title="Users" total={list.total}>
        <FilterBar
          q={params.q}
          placeholder="Email, name or user id"
          selects={[
            {
              name: "filter",
              label: "Filter",
              value: filter,
              options: [
                ["all", "All users"],
                ["blocked", "Blocked"],
                ["unverified", "Unverified email"],
                ["admins", "Admins"],
              ],
            },
          ]}
        />
      </PageHeader>
      <Table head={["User", "Shop", "Joined", "Credits", "Photos", "Plan", "Status"]} empty="No users found.">
        {list.rows.map((row) => (
          <tr key={row.id} className="hover:bg-cream/40">
            <td className={td}>
              <UserLink id={row.id} user={row} />
              <span className="block text-xs text-ink-muted">
                {row.name || "No name"}
                {row.isAdmin ? " · admin" : ""}
              </span>
            </td>
            <td className={td}>
              {shops.get(row.id) ? (
                <>
                  <span className="block">{shops.get(row.id)!.shopName}</span>
                  <span className="block text-xs text-ink-muted">{stateName(shops.get(row.id)!.state)}</span>
                </>
              ) : (
                <span className="text-xs text-ink-muted">Not set up</span>
              )}
            </td>
            <td className={`${td} text-ink-muted`}>{adminDate.format(row.createdAt)}</td>
            <td className={`${td} tabular-nums`}>{row.balance}</td>
            <td className={`${td} tabular-nums`}>{row.generations}</td>
            <td className={`${td} capitalize`}>{row.plan ?? "None"}</td>
            <td className={`${td} space-x-1`}>
              {row.blocked ? <Badge tone="bad">Blocked</Badge> : <Badge tone="good">Active</Badge>}
              {row.emailVerified ? null : <Badge tone="warn">Unverified</Badge>}
            </td>
          </tr>
        ))}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/users", params, { page: String(p) })} />
    </section>
  );
}
