import NextLink from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { adminStats, listUsersForAdmin } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata = { title: "Users" };

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <AdminDashboard searchParams={searchParams} />
    </Suspense>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function AdminDashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin("/admin");
  const params = await searchParams;
  const query = one(params.q) ?? "";
  const filter = one(params.filter) === "blocked" ? "blocked" : "all";
  const page = Number(one(params.page)) || 1;

  const [stats, list] = await Promise.all([adminStats(), listUsersForAdmin({ query, filter, page })]);
  const pageHref = (p: number) => `/admin?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(filter === "blocked" ? { filter } : {}), page: String(p) })}`;

  const tiles: [string, number][] = [
    ["Users", stats.users],
    ["New (7 days)", stats.newUsers7d],
    ["Blocked", stats.blocked],
    ["Photos (24 h)", stats.generations24h],
    ["Photos (all)", stats.generationsTotal],
    ["Active plans", stats.activePlans],
    ["Paid credits (30 d)", stats.paidCredits30d],
  ];

  return (
    <div className="space-y-10">
      <section aria-label="Overview" className="grid grid-cols-2 gap-px border border-obsidian/10 bg-obsidian/10 sm:grid-cols-4 lg:grid-cols-7">
        {tiles.map(([label, value]) => (
          <div key={label} className="bg-white p-4">
            <p className="eyebrow text-[0.6rem] text-ink-muted">{label}</p>
            <p className="mt-2 font-display text-3xl text-obsidian tabular-nums">{value.toLocaleString("en-IN")}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="users-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 id="users-heading" className="font-display text-3xl text-obsidian">
            Users <span className="text-lg text-ink-muted">({list.total.toLocaleString("en-IN")})</span>
          </h1>
          <form className="flex flex-wrap items-center gap-2" role="search">
            <label htmlFor="admin-q" className="sr-only">
              Search users
            </label>
            <input
              id="admin-q"
              name="q"
              defaultValue={query}
              placeholder="Email, name or id"
              className="w-64 rounded-xs border border-obsidian/20 bg-white px-3 py-2 text-sm"
            />
            <label htmlFor="admin-filter" className="sr-only">
              Filter
            </label>
            <select id="admin-filter" name="filter" defaultValue={filter} className="rounded-xs border border-obsidian/20 bg-white px-3 py-2 text-sm">
              <option value="all">All users</option>
              <option value="blocked">Blocked only</option>
            </select>
            <button type="submit" className="rounded-xs bg-obsidian px-4 py-2 text-sm text-ivory">
              Search
            </button>
          </form>
        </div>

        <div className="mt-5 overflow-x-auto border border-obsidian/10 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-obsidian/10 bg-cream/50 text-xs text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">User</th>
                <th scope="col" className="px-4 py-3 font-medium">Joined</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Credits</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Photos</th>
                <th scope="col" className="px-4 py-3 font-medium">Plan</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian/10">
              {list.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                    No users found.
                  </td>
                </tr>
              ) : (
                list.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-cream/40">
                    <td className="px-4 py-3">
                      <NextLink href={`/admin/users/${row.id}`} className="font-medium text-obsidian underline-offset-4 hover:underline">
                        {row.email}
                      </NextLink>
                      <span className="block text-xs text-ink-muted">
                        {row.name || "Not set"}
                        {row.isAdmin ? " · admin" : ""}
                        {row.emailVerified ? "" : " · unverified"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{dateFormat.format(row.createdAt)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.balance}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.generations}</td>
                    <td className="px-4 py-3 capitalize">{row.plan ?? "None"}</td>
                    <td className="px-4 py-3">
                      {row.blocked ? (
                        <span className="rounded-full bg-[#9b2c2c]/10 px-2 py-0.5 text-xs text-[#9b2c2c]">Blocked</span>
                      ) : (
                        <span className="rounded-full bg-[#2f5d3a]/10 px-2 py-0.5 text-xs text-[#2f5d3a]">Active</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {list.pages > 1 ? (
          <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
            {list.page > 1 ? <NextLink href={pageHref(list.page - 1)}>← Previous</NextLink> : <span />}
            <span className="text-ink-muted">
              Page {list.page} of {list.pages}
            </span>
            {list.page < list.pages ? <NextLink href={pageHref(list.page + 1)}>Next →</NextLink> : <span />}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
