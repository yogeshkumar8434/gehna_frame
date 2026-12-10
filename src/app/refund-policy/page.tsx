import type { Metadata } from "next";
import NextLink from "next/link";
import { LegalPage, MailLink, type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy",
  description:
    "GehnaFrame's cancellation and refund policy for monthly plans and credit top-ups, including automatic credit returns and how to get help with a result.",
  alternates: { canonical: "/refund-policy" },
};

/** Must match how billing works (src/lib/billing). Have it reviewed by a legal adviser. */
const LAST_UPDATED = "10 December 2026";

const link = "font-medium text-obsidian underline decoration-champagne underline-offset-4";

const sections: LegalSection[] = [
  {
    id: "final",
    title: "All payments are final",
    body: (
      <>
        <p>
          GehnaFrame provides a digital service: credits are added to your account immediately after payment and can be
          used straight away. For this reason, <strong>all payments are final and non-refundable</strong>. This applies to:
        </p>
        <ul>
          <li>monthly plans (Starter, Growth and Brand / Studio), including renewals;</li>
          <li>credit top-up packs;</li>
          <li>unused credits, partially used billing periods and plan changes.</li>
        </ul>
        <p>
          Please review the plans and our sample results before purchasing. If you have any questions before you buy, we are
          happy to help at <MailLink subject="Question before purchase" />.
        </p>
      </>
    ),
  },
  {
    id: "credits",
    title: "Automatic credit returns",
    body: (
      <p>
        If a photo cannot be created because of a technical problem on our side, the credit used for it is returned to your
        account automatically. You do not need to contact us for this; the returned credit appears in your credit history.
        Credits are returned to your GehnaFrame balance and are not exchanged for money.
      </p>
    ),
  },
  {
    id: "satisfaction",
    title: "Not happy with a result?",
    body: (
      <>
        <p>
          AI photography depends on the photo you start with, and occasionally a result may not meet your expectations. If
          that happens, we want to make it right. Write to us at <MailLink subject="Help with a result" /> or through our{" "}
          <NextLink href="/contact" className={link}>
            contact form
          </NextLink>{" "}
          with:
        </p>
        <ul>
          <li>the email address of your account;</li>
          <li>the date of the photo and the style you used;</li>
          <li>a short description of what went wrong.</li>
        </ul>
        <p>
          Our team will review your request and work with you on it, for example by advising on a better source photo or
          style, or re-running the photo. Any credits added in this way are at our discretion and do not create a right to a
          monetary refund.
        </p>
      </>
    ),
  },
  {
    id: "renewals",
    title: "Subscription renewals",
    body: (
      <p>
        Monthly plans renew automatically each month through Razorpay until renewal is stopped. You can stop future renewals
        from your billing page; your plan and credits stay available until the end of the month you have already paid for,
        and you will not be charged again. Stopping renewal does not refund the current or any earlier billing period.
      </p>
    ),
  },
  {
    id: "errors",
    title: "Duplicate or incorrect charges",
    body: (
      <p>
        If you are charged more than once for the same purchase, or charged an incorrect amount because of a technical
        error, contact us within 7 days of the charge with your payment reference. After verifying the error, we will refund
        the excess amount to your original payment method. Refunds are processed through Razorpay and usually reach your
        account within 5–7 working days, depending on your bank.
      </p>
    ),
  },
  {
    id: "chargebacks",
    title: "Chargebacks",
    body: (
      <p>
        If you have a concern about a payment, please contact us first so we can resolve it quickly. Disputing a valid
        payment with your bank may lead to the suspension of your account while the dispute is reviewed.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <p>
        For any question about this policy or a payment, email <MailLink subject="Billing" /> with the subject
        &ldquo;Billing&rdquo;. This policy is governed by the laws of India.
      </p>
    ),
  },
];

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Cancellation & Refund Policy"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          This policy explains how payments, renewals and refunds work for GehnaFrame&rsquo;s monthly plans and credit
          top-ups. By making a purchase, you agree to this policy.
        </p>
      }
      summary={[
        "All payments for plans and top-ups are final and non-refundable.",
        "If a photo can't be created because of a technical problem, its credit is returned to your account automatically.",
        "Not happy with a result? Contact us and our team will work with you on it.",
        "Duplicate or incorrect charges caused by a technical error are refunded after verification.",
      ]}
      sections={sections}
    />
  );
}
