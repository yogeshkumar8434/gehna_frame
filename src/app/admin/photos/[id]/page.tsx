import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminImage, Badge, Mono, UserLink, adminDateTime, statusTone } from "@/components/admin/ui";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { requireAdmin } from "@/lib/admin/guard";
import { getGenerationForAdmin, userRefs } from "@/lib/admin/lists";

export const metadata = { title: "Photo" };

export default function AdminPhotoPage({ params }: PageProps<"/admin/photos/[id]">) {
  return (
    <Suspense fallback={<FormSkeleton rows={4} />}>
      <PhotoDetail params={params} />
    </Suspense>
  );
}

/** One photo: the customer's upload next to the generated result. */
async function PhotoDetail({ params }: { params: PageProps<"/admin/photos/[id]">["params"] }) {
  const { id } = await params;
  await requireAdmin(`/admin/photos/${id}`);
  const photo = await getGenerationForAdmin(id);
  if (!photo) notFound();
  const uid = photo.userId.toHexString();
  const user = (await userRefs([photo.userId])).get(uid);
  const base = `/api/admin/generations/${id}/image`;

  return (
    <section>
      <NextLink href="/admin/photos" className="text-sm text-ink-muted hover:text-obsidian">
        ← All photos
      </NextLink>
      <h1 className="mt-4 font-display text-3xl text-obsidian capitalize">{photo.jewelleryType ?? "Photo"}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-muted">
        <UserLink id={uid} user={user} />
        <Badge tone={statusTone(photo.status)}>{photo.status}</Badge>
        {photo.output?.watermarked ? <Badge tone="muted">Watermarked</Badge> : null}
        <span className="capitalize">{[photo.input?.style, photo.input?.format].filter(Boolean).join(" · ")}</span>
        <time dateTime={photo.createdAt.toISOString()}>{adminDateTime.format(photo.createdAt)}</time>
        <Mono>{id}</Mono>
      </div>
      {photo.error ? (
        <p className="mt-3 text-sm text-[#9b2c2c]">
          {photo.error.code}: {photo.error.message}
        </p>
      ) : null}
      <p className="mt-3 text-xs text-ink-muted">Private customer photos. Opening them is recorded in the audit log. Click an image for full size.</p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {photo.originalImageKey ? (
          <AdminImage href={`${base}?variant=original`} src={`${base}?variant=original`} caption="Uploaded by the customer" fit="contain" />
        ) : (
          <NoImage text="No uploaded photo stored" />
        )}
        {photo.generatedImageKey ? (
          <AdminImage href={`${base}?variant=generated`} src={`${base}?variant=preview`} caption="Generated" fit="contain" />
        ) : (
          <NoImage text="No generated photo stored" />
        )}
      </div>
    </section>
  );
}

function NoImage({ text }: { text: string }) {
  return <div className="flex aspect-[4/5] items-center justify-center bg-cream text-center text-sm text-ink-muted">{text}</div>;
}
