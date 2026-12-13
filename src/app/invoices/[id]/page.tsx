import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { PrintInvoiceButton } from "@/components/billing/PrintInvoiceButton";
import { BrandMark } from "@/components/landing/Brand";
import { site } from "@/content/site";
import { isAdminUser } from "@/lib/admin/guard";
import { requireSession } from "@/lib/auth/session";
import { formatInr, invoiceFileName, splitInclusiveGst, GST_RATE } from "@/lib/billing/invoice-format";
import { getInvoice, invoiceSeller } from "@/lib/billing/invoices";

export const metadata: Metadata = {
  title: "Invoice",
  robots: { index: false, follow: false },
};

export default function InvoicePage({ params }: PageProps<"/invoices/[id]">) {
  return (
    <div className="min-h-full bg-cream/40 px-4 py-8 sm:py-12 print:bg-white print:p-0" data-private>
      <Suspense fallback={<FormSkeleton rows={6} />}>
        <Invoice params={params} />
      </Suspense>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
const dateTimeFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

// "topup" invoices are one-time credit packs (and older top-ups); "subscription" is the retired monthly plan.
const KIND_LABEL = { trial: "Trial pack", topup: "Credit pack", subscription: "Monthly plan" } as const;

async function Invoice({ params }: { params: PageProps<"/invoices/[id]">["params"] }) {
  const { id } = await params;
  const { user } = await requireSession(`/invoices/${id}`);
  const invoice = await getInvoice(id);
  // Someone else's invoice looks exactly like a missing one.
  if (!invoice || (invoice.userId.toHexString() !== user.id && !isAdminUser(user))) notFound();

  const seller = invoiceSeller();
  const gst = seller.gstin ? splitInclusiveGst(invoice.amountPaise) : null;
  const isOwner = invoice.userId.toHexString() === user.id;
  const unitPrice = formatInr(invoice.amountPaise);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <NextLink href={isOwner ? "/billing#invoices" : `/admin/invoices`} className="text-sm text-ink-muted hover:text-obsidian">
          ← {isOwner ? "Back to Plans & credits" : "Back to invoices"}
        </NextLink>
        <PrintInvoiceButton fileName={invoiceFileName(invoice.number)} />
      </div>

      <article className="border border-obsidian/10 bg-white p-7 text-obsidian shadow-sm sm:p-12 print:border-0 print:p-0 print:shadow-none">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-obsidian/10 pb-7">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark className="size-11 text-obsidian" />
              <div>
                <p className="font-display text-[1.7rem] leading-none">GehnaFrame</p>
                <p className="mt-1 text-[0.7rem] tracking-[0.18em] text-champagne-deep uppercase">AI jewellery photography</p>
              </div>
            </div>
            <div className="mt-5 space-y-0.5 text-sm text-ink-muted">
              <p className="font-medium text-obsidian">{seller.legalName}</p>
              {seller.address ? <p className="whitespace-pre-line">{seller.address}</p> : null}
              {seller.gstin ? <p>GSTIN: {seller.gstin}</p> : null}
              <p>{site.email}</p>
              <p>{site.url.replace(/^https?:\/\//, "")}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display text-4xl">{seller.gstin ? "Tax Invoice" : "Invoice"}</p>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-end gap-3">
                <dt className="text-ink-muted">Invoice no.</dt>
                <dd className="font-medium tabular-nums">{invoice.number}</dd>
              </div>
              <div className="flex justify-end gap-3">
                <dt className="text-ink-muted">Date</dt>
                <dd>{dateFormat.format(invoice.paidAt)}</dd>
              </div>
            </dl>
            <p className="mt-4 inline-block rounded-full bg-[#2f5d3a]/10 px-3 py-1 text-xs font-semibold tracking-[0.12em] text-[#2f5d3a] uppercase">Paid</p>
          </div>
        </header>

        {/* Parties */}
        <section className="grid gap-6 border-b border-obsidian/10 py-7 sm:grid-cols-2">
          <div>
            <p className="eyebrow text-champagne-deep">Billed to</p>
            <p className="mt-3 font-medium">{invoice.customer.name || "GehnaFrame customer"}</p>
            <p className="text-sm text-ink-muted">{invoice.customer.email}</p>
          </div>
          <div className="sm:text-right">
            <p className="eyebrow text-champagne-deep">Payment</p>
            <dl className="mt-3 space-y-1 text-sm">
              <div>
                <dt className="inline text-ink-muted">Paid on </dt>
                <dd className="inline">{dateTimeFormat.format(invoice.paidAt)} IST</dd>
              </div>
              <div>
                <dt className="inline text-ink-muted">Method </dt>
                <dd className="inline">{invoice.paymentMethod ?? "Online payment (Razorpay)"}</dd>
              </div>
              <div>
                <dt className="inline text-ink-muted">Payment ID </dt>
                <dd className="inline break-all tabular-nums">{invoice.razorpayPaymentId}</dd>
              </div>
              {invoice.razorpayOrderId ? (
                <div>
                  <dt className="inline text-ink-muted">Order ID </dt>
                  <dd className="inline break-all">{invoice.razorpayOrderId}</dd>
                </div>
              ) : null}
              {invoice.razorpaySubscriptionId ? (
                <div>
                  <dt className="inline text-ink-muted">Subscription ID </dt>
                  <dd className="inline break-all">{invoice.razorpaySubscriptionId}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </section>

        {/* Line items */}
        <section className="py-7">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-obsidian/15 text-xs tracking-[0.12em] text-ink-muted uppercase">
                <th scope="col" className="pb-3 font-medium">Description</th>
                <th scope="col" className="pb-3 text-right font-medium">Credits</th>
                <th scope="col" className="pb-3 text-right font-medium">Qty</th>
                <th scope="col" className="pb-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-obsidian/10 align-top">
                <td className="py-4 pr-4">
                  <p className="font-medium">{invoice.description}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {KIND_LABEL[invoice.kind]} · 1 credit = 1 AI jewellery photo
                  </p>
                </td>
                <td className="py-4 text-right tabular-nums">{invoice.credits}</td>
                <td className="py-4 text-right tabular-nums">1</td>
                <td className="py-4 text-right tabular-nums">{unitPrice}</td>
              </tr>
            </tbody>
          </table>

          <dl className="mt-5 ml-auto w-full max-w-xs space-y-2 text-sm">
            {gst ? (
              <>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Taxable value</dt>
                  <dd className="tabular-nums">{formatInr(gst.taxablePaise)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">GST @ {Math.round(GST_RATE * 100)}%</dt>
                  <dd className="tabular-nums">{formatInr(gst.gstPaise)}</dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="tabular-nums">{unitPrice}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-obsidian/15 pt-3 text-base font-semibold">
              <dt>Total paid</dt>
              <dd className="tabular-nums">{unitPrice}</dd>
            </div>
            <p className="text-right text-xs text-ink-muted">Amount in Indian Rupees (INR){gst ? ", inclusive of GST" : ""}</p>
          </dl>
        </section>

        {/* Footer */}
        <footer className="border-t border-obsidian/10 pt-6 text-xs leading-relaxed text-ink-muted">
          <p>Thank you for choosing GehnaFrame. The credits above were added to your account when this payment was confirmed.</p>
          <p className="mt-2">
            Questions about this invoice? Write to {site.email} and mention invoice {invoice.number}. Refunds are handled under our refund policy at{" "}
            {site.url.replace(/^https?:\/\//, "")}/refund-policy.
          </p>
          <p className="mt-2">This is a computer-generated invoice and does not require a signature.</p>
        </footer>
      </article>
    </div>
  );
}
