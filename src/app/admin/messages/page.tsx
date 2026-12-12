import NextLink from "next/link";
import { Suspense } from "react";
import { Badge, FilterBar, PageHeader, Pager, Table, adminDateTime, hrefWith, one, td } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { listMessages } from "@/lib/admin/lists";

export const metadata = { title: "Messages" };

export default function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Messages searchParams={searchParams} />
    </Suspense>
  );
}

async function Messages({ searchParams }: { searchParams: PageProps<"/admin/messages">["searchParams"] }) {
  await requireAdmin("/admin/messages");
  const sp = await searchParams;
  const params = { q: one(sp.q), status: one(sp.status), page: one(sp.page) };
  const list = await listMessages({ ...params, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Messages" total={list.total}>
        <FilterBar
          q={params.q}
          placeholder="Name, email, topic or text"
          selects={[{ name: "status", label: "Status", value: params.status, options: [["", "All messages"], ["new", "New"], ["handled", "Handled"]] }]}
        />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">Everything sent through the contact and custom-order forms.</p>
      <Table head={["From", "Topic", "Message", "Status", "Received"]} empty="No messages match." minWidth={880}>
        {list.rows.map((m) => {
          const handled = m.status === "handled";
          return (
            <tr key={m._id.toHexString()} className={handled ? "" : "bg-cream/30"}>
              <td className={td}>
                <span className="font-medium">{m.name}</span>
                <span className="block text-xs break-all text-ink-muted">{m.email}</span>
                {m.phone ? <span className="block text-xs text-ink-muted">{m.phone}</span> : null}
              </td>
              <td className={td}>{m.topic}</td>
              <td className={`${td} max-w-md`}>
                <NextLink href={`/admin/messages/${m._id.toHexString()}`} className="line-clamp-2 hover:underline">
                  {m.message}
                </NextLink>
              </td>
              <td className={td}>
                <Badge tone={handled ? "good" : "warn"}>{handled ? "handled" : "new"}</Badge>
              </td>
              <td className={`${td} whitespace-nowrap text-ink-muted`}>{adminDateTime.format(m.createdAt)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/messages", params, { page: String(p) })} />
    </section>
  );
}
