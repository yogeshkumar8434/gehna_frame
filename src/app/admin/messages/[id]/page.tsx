import { ObjectId } from "mongodb";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MessageStatusForm } from "@/components/admin/AdminForms";
import { Badge, adminDateTime } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { contactMessages } from "@/lib/db/collections";
import { users } from "@/lib/db/users";

export const metadata = { title: "Message" };

export default function MessagePage({ params }: PageProps<"/admin/messages/[id]">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Message params={params} />
    </Suspense>
  );
}

async function Message({ params }: { params: PageProps<"/admin/messages/[id]">["params"] }) {
  const { id } = await params;
  await requireAdmin(`/admin/messages/${id}`);
  if (!ObjectId.isValid(id)) notFound();
  const message = await contactMessages().findOne({ _id: new ObjectId(id) });
  if (!message) notFound();
  const [account, others] = await Promise.all([
    users().findOne({ email: message.email }, { projection: { _id: 1 } }),
    contactMessages().countDocuments({ email: message.email }),
  ]);
  const handled = message.status === "handled";
  const reply = `mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(`Re: ${message.topic} (GehnaFrame)`)}`;

  return (
    <div className="max-w-3xl space-y-6">
      <NextLink href="/admin/messages" className="text-sm text-ink-muted hover:text-obsidian">
        ← All messages
      </NextLink>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-obsidian">{message.topic}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {message.name} · {message.email}
            {message.phone ? ` · ${message.phone}` : ""} · {adminDateTime.format(message.createdAt)}
          </p>
        </div>
        <Badge tone={handled ? "good" : "warn"}>{handled ? "handled" : "new"}</Badge>
      </div>

      <section className="border border-obsidian/10 bg-white p-6">
        <p className="text-sm leading-relaxed whitespace-pre-wrap text-obsidian">{message.message}</p>
      </section>

      <section className="space-y-3 border border-obsidian/10 bg-white p-6 text-sm">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <a href={reply} className="font-medium underline decoration-champagne underline-offset-4">
            Reply by email
          </a>
          {account ? (
            <NextLink href={`/admin/users/${account._id.toHexString()}`} className="underline decoration-champagne underline-offset-4">
              Open their account
            </NextLink>
          ) : (
            <span className="text-ink-muted">No account with this email</span>
          )}
          {others > 1 ? (
            <NextLink href={`/admin/messages?q=${encodeURIComponent(message.email)}`} className="underline decoration-champagne underline-offset-4">
              {others} messages from this email
            </NextLink>
          ) : null}
        </div>
        {handled && message.handledAt ? (
          <p className="text-ink-muted">
            Handled by {message.handledBy ?? "an admin"} on {adminDateTime.format(message.handledAt)}
          </p>
        ) : null}
        {message.emailed ? null : <p className="text-[#8a5a00]">The notification email for this message was not delivered to the inbox.</p>}
        <MessageStatusForm messageId={id} status={handled ? "handled" : "new"} note={message.adminNote} />
      </section>
    </div>
  );
}
