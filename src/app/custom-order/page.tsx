import type { Metadata } from "next";
import { Check, PhoneCall } from "lucide-react";
import { CallRequestForm } from "@/components/contact/CallRequestForm";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container } from "@/components/landing/primitives";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Custom & Bulk Jewellery Photography Orders",
  description:
    "Photographing hundreds of jewellery designs? Request a call for custom pricing, bulk orders and help getting your whole catalogue photographed with GehnaFrame.",
  alternates: { canonical: "/custom-order" },
};

const POINTS = [
  "Custom pricing for large monthly volumes",
  "Help choosing the right styles for your catalogue",
  "Ideal for wholesalers, manufacturers and multi-store brands",
  "A real person calls you back, with no obligation",
];

export default function CustomOrderPage() {
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36 sm:pb-32">
        <Container className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="eyebrow flex items-center gap-3 text-champagne-deep">
              <span aria-hidden className="h-px w-8 bg-champagne" />
              Custom order
            </p>
            <h1 className="mt-6 font-display text-display-md font-medium">
              A big catalogue? <em className="text-champagne-deep">Let&rsquo;s talk.</em>
            </h1>
            <p className="mt-5 max-w-md text-[1.02rem] leading-relaxed text-ink-muted">
              If you need more photos than our plans include, leave your number. We&rsquo;ll call you to understand your
              jewellery and share a custom quote.
            </p>
            <ul className="mt-8 space-y-3">
              {POINTS.map((p) => (
                <li key={p} className="flex gap-3 leading-relaxed">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-champagne-deep" strokeWidth={2} />
                  {p}
                </li>
              ))}
            </ul>
            <p className="mt-10 flex items-center gap-3 border-t border-obsidian/12 pt-8 text-sm text-ink-muted">
              <PhoneCall aria-hidden className="size-4 text-champagne-deep" strokeWidth={1.5} />
              Prefer email? Write to{" "}
              <a href={`mailto:${site.email}`} className="text-obsidian underline decoration-champagne underline-offset-4">
                {site.email}
              </a>
            </p>
          </div>
          <div className="border border-obsidian/10 bg-cream/60 p-6 sm:p-10 lg:col-span-7">
            <CallRequestForm email={site.email} />
          </div>
        </Container>
      </main>
      <Footer anchorBase="/" />
    </>
  );
}
