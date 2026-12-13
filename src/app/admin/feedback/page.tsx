import { Suspense } from "react";
import { FeedbackStatusButton } from "@/components/admin/AdminForms";
import { Badge, FilterBar, PageHeader, Pager, UserLink, adminDateTime, hrefWith, one } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { commonText } from "@/i18n/messages/common";
import { feedbackText } from "@/i18n/messages/feedback";
import { requireAdmin } from "@/lib/admin/guard";
import { listFeedback } from "@/lib/admin/lists";
import { STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { isFeedbackReason } from "@/lib/feedback/schema";

export const metadata = { title: "Photo feedback" };

export default function FeedbackPage({ searchParams }: PageProps<"/admin/feedback">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <Feedback searchParams={searchParams} />
    </Suspense>
  );
}

const isStyle = (value: unknown): value is StyleId => typeof value === "string" && (STYLE_IDS as readonly string[]).includes(value);
const reasonLabel = (r: string) => (isFeedbackReason(r) ? feedbackText.en.reasons[r] : r);

async function Feedback({ searchParams }: { searchParams: PageProps<"/admin/feedback">["searchParams"] }) {
  await requireAdmin("/admin/feedback");
  const sp = await searchParams;
  const params = { q: one(sp.q), status: one(sp.status), page: one(sp.page) };
  const list = await listFeedback({ ...params, page: Number(params.page) || 1 });

  return (
    <section>
      <PageHeader title="Photo feedback" total={list.total}>
        <FilterBar
          q={params.q}
          placeholder="Customer email or name"
          selects={[{ name: "status", label: "Status", value: params.status, options: [["", "All feedback"], ["new", "New"], ["reviewed", "Reviewed"]] }]}
        />
      </PageHeader>
      <p className="mt-2 text-xs text-ink-muted">
        What customers say went wrong with their photos, to improve the AI. Only the photos they chose to send are shown.
      </p>

      {list.rows.length === 0 ? (
        <p className="mt-5 border border-obsidian/10 bg-white px-4 py-8 text-center text-sm text-ink-muted">No feedback matches.</p>
      ) : (
        <ol className="mt-5 flex flex-col gap-5">
          {list.rows.map((f) => {
            const fid = f._id.toHexString();
            const uid = f.userId.toHexString();
            const user = list.users.get(uid);
            const shop = list.shops.get(uid);
            const reviewed = f.status === "reviewed";
            return (
              <li key={fid} className={`border border-obsidian/10 p-5 ${reviewed ? "bg-white" : "bg-cream/30"}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 text-sm">
                    <UserLink id={uid} user={user} />
                    <span className="block text-xs text-ink-muted">
                      {[user?.name, shop].filter(Boolean).join(" · ") || "No name or shop on file"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <Badge tone={reviewed ? "good" : "warn"}>{reviewed ? "reviewed" : "new"}</Badge>
                    <time dateTime={f.createdAt.toISOString()} className="whitespace-nowrap text-ink-muted">
                      {adminDateTime.format(f.createdAt)}
                    </time>
                    {f.locale === "hi" ? <span className="text-xs text-ink-muted">Sent in Hindi</span> : null}
                  </div>
                </div>

                {f.reasons.length > 0 ? (
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Reasons">
                    {f.reasons.map((r) => (
                      <li key={r}>
                        <Badge tone="muted">{reasonLabel(r)}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="mt-3 max-w-3xl text-sm break-words whitespace-pre-wrap text-obsidian">{f.text}</p>

                <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {f.photos.map((p) => {
                    const gid = p.generationId.toHexString();
                    const base = `/api/admin/feedback/${fid}/image?photo=${gid}`;
                    const style = isStyle(p.style) ? commonText.en.styles[p.style].name : p.style;
                    return (
                      <li key={gid} className="border border-obsidian/10 bg-white p-2">
                        <div className="grid grid-cols-2 gap-2">
                          <AdminImage href={`${base}&variant=generated`} src={`${base}&variant=preview`} caption="Generated" />
                          {p.originalImageKey ? (
                            <AdminImage href={`${base}&variant=original`} src={`${base}&variant=original`} caption="Original upload" />
                          ) : (
                            <div className="flex aspect-[4/5] items-center justify-center bg-cream text-center text-xs text-ink-muted">No original stored</div>
                          )}
                        </div>
                        <p className="mt-2 text-xs text-ink-muted capitalize">
                          {[p.jewelleryType, style].filter(Boolean).join(" · ") || "Type and style not recorded"}
                        </p>
                        <p className="font-mono text-[0.65rem] break-all text-ink-muted">{gid}</p>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <FeedbackStatusButton feedbackId={fid} status={reviewed ? "reviewed" : "new"} />
                  {reviewed && f.reviewedBy ? (
                    <span className="text-xs text-ink-muted">
                      Reviewed by {f.reviewedBy}
                      {f.reviewedAt ? ` on ${adminDateTime.format(f.reviewedAt)}` : ""}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => hrefWith("/admin/feedback", params, { page: String(p) })} />
    </section>
  );
}

function AdminImage({ href, src, caption }: { href: string; src: string; caption: string }) {
  return (
    <figure>
      <a href={href} target="_blank" rel="noopener noreferrer" className="block aspect-[4/5] overflow-hidden bg-cream">
        {/* eslint-disable-next-line @next/next/no-img-element -- private image served by an admin-only API route */}
        <img src={src} alt={caption} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        <span className="sr-only"> (opens full size in a new tab)</span>
      </a>
      <figcaption className="mt-1 text-xs text-ink-muted">{caption}</figcaption>
    </figure>
  );
}
