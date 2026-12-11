import type { Metadata } from "next";
import NextLink from "next/link";
import { LegalPage, MailLink, type LegalSection } from "@/components/legal/LegalPage";
import { AnalyticsPreferences } from "@/components/analytics/AnalyticsPreferences";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How GehnaFrame collects, uses, stores and protects your personal data and the jewellery photos you upload, and the rights you have under Indian law.",
  alternates: { canonical: "/privacy" },
};

/**
 * Plain-language privacy policy describing what the app actually does.
 * Keep it in sync with the code (auth, storage, providers, analytics). It should
 * be reviewed by a qualified legal adviser before being relied on.
 */
const LAST_UPDATED = "11 December 2026";

const link = "font-medium text-obsidian underline decoration-champagne underline-offset-4";

const sections: LegalSection[] = [
  {
    id: "collect",
    title: "Information we collect",
    body: (
      <>
        <p>We collect only the information we need to provide and protect the service:</p>
        <ul>
          <li>
            <strong>Account information:</strong> your name, email address and password (stored only as a secure,
            one-way hash). If you choose to sign in with Google, Google shares your name, email address and profile picture
            with us.
          </li>
          <li>
            <strong>Your photos and creations:</strong> the jewellery photos you upload, the photographs we generate for
            you, and details of each request, such as the style you selected and the AI&rsquo;s description of the piece.
          </li>
          <li>
            <strong>Purchases and credits:</strong> your plan, credit balance and history, and payment references such as
            order, payment and subscription IDs, amounts and status. Card, UPI and bank details are entered directly on our
            payment partner Razorpay&rsquo;s secure checkout and are never seen or stored by us.
          </li>
          <li>
            <strong>Security information:</strong> for each sign-in session, the IP address and browser type, used to keep
            your account secure and detect misuse.
          </li>
          <li>
            <strong>Messages:</strong> your name, email address and message when you contact us. To protect the contact form
            from spam, we store a one-way hash of your IP address, not the address itself.
          </li>
          <li>
            <strong>Website and product usage:</strong> pages viewed, referring website and campaign, browser, device type,
            approximate country, the buttons and features you use, page performance and errors. To improve the site we may
            also record anonymised replays of how pages are used (clicks, scrolling and navigation). Everything you type into
            forms is hidden, and your photos, account details and payment information are never recorded. When you are signed
            in, this is linked to your account by an internal id, never your name or email. You can switch this off at any
            time (see <a href="#cookies">Cookies and analytics</a>).
          </li>
        </ul>
        <p>
          We do not collect sensitive personal data such as health, biometric or government identity information, and we
          ask that you do not upload it.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use your information",
    body: (
      <>
        <ul>
          <li>To create and manage your account, verify your email address and let you reset your password.</li>
          <li>To analyse the jewellery in your photos and generate the photographs you request, and to let you view and download them.</li>
          <li>To process payments, add and track credits, manage subscriptions, and return credits when a photo cannot be created.</li>
          <li>To send essential service emails, such as verification, password reset, payment and low-credit notices.</li>
          <li>To respond to your questions and support requests.</li>
          <li>To keep the service secure, prevent fraud and abuse, and meet our legal obligations.</li>
          <li>To understand, in aggregate, how the website is used so that we can improve it.</li>
        </ul>
        <p>
          We do not sell or rent your personal data. We do not use your photos for advertising, and we never publish your
          uploads or generated images. They are visible only to you through your account.
        </p>
      </>
    ),
  },
  {
    id: "basis",
    title: "Legal basis for processing",
    body: (
      <p>
        We process your personal data under India&rsquo;s Digital Personal Data Protection Act, 2023 on the basis of the
        consent you give when you create an account and use the service, and for legitimate uses permitted by law, such as
        completing a purchase you request, preventing fraud and complying with legal obligations. You can withdraw your
        consent at any time (see &ldquo;Your rights&rdquo;); this does not affect processing carried out before you withdraw it.
      </p>
    ),
  },
  {
    id: "share",
    title: "How we share information",
    body: (
      <>
        <p>
          We share personal data only with carefully selected service providers who process it on our behalf, under
          contract, and only for the purposes described in this policy. They include providers of:
        </p>
        <ul>
          <li>cloud hosting, secure file storage and databases;</li>
          <li>AI image analysis and generation, which receive the photos you upload in order to create your photographs;</li>
          <li>payment processing and subscription billing;</li>
          <li>email delivery and account security;</li>
          <li>product analytics, error monitoring and network protection (PostHog);</li>
        </ul>
        <p>
          If you choose to sign in with Google, Google processes that sign-in under its own privacy policy. We may also
          disclose information if required by law, court order or a government authority, or where necessary to protect the
          rights, property or safety of our users, the public or GehnaFrame.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "International data transfers",
    body: (
      <p>
        Some of our service providers store or process data on servers outside India. Where this happens, we choose
        providers that apply strong security and confidentiality commitments, and we transfer data only as permitted under
        Indian law.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep information",
    body: (
      <ul>
        <li>
          <strong>Account data, photos and history:</strong> for as long as your account is active, so you can return to
          your work.
        </li>
        <li>
          <strong>Payment and billing records:</strong> for as long as required by tax and accounting laws.
        </li>
        <li>
          <strong>Messages:</strong> for as long as needed to handle your request and any follow-up.
        </li>
        <li>
          <strong>After account deletion:</strong> we delete or anonymise your personal data and images, except for records
          we are legally required to keep.
        </li>
      </ul>
    ),
  },
  {
    id: "security",
    title: "How we protect information",
    body: (
      <p>
        All data is encrypted in transit using HTTPS. Your photos are stored privately and are shown to you only through
        short-lived, signed links. Passwords are stored as one-way hashes, and access to our systems is restricted to what
        is needed to run the service. No method of storage or transmission is completely secure, but we work to protect your
        information and will act promptly, including notifying you and the authorities where required, if a security
        incident affects your data.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>Subject to applicable law, you have the right to:</p>
        <ul>
          <li>request a summary of the personal data we hold about you and how we use it;</li>
          <li>have inaccurate or incomplete data corrected or updated;</li>
          <li>have your account, photos and personal data erased;</li>
          <li>withdraw your consent to further processing;</li>
          <li>nominate another person to exercise these rights on your behalf in the event of death or incapacity;</li>
          <li>raise a question or complaint with us about how your data is handled.</li>
        </ul>
        <p>
          To make a request, email <MailLink subject="Privacy request" /> from the email address linked to your account, or
          use our{" "}
          <NextLink href="/contact" className={link}>
            contact form
          </NextLink>{" "}
          and choose &ldquo;Privacy request&rdquo;. We may need to verify your identity before acting on a request.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and analytics",
    body: (
      <>
        <p>
          We use essential cookies, which keep you signed in and secure your session, and first-party analytics cookies and
          local storage (PostHog) to understand how the site is used and to find errors. We do not use advertising or
          cross-site tracking cookies. If your browser sends a Do Not Track or Global Privacy Control signal, analytics stay
          off unless you turn them on. The payment window provided by our payment partner may set its own cookies while you
          complete a payment.
        </p>
        <AnalyticsPreferences />
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        GehnaFrame is a business service intended for people aged 18 and over. We do not knowingly collect personal data
        from children. If you believe a child has provided us with personal data, please contact us and we will delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy from time to time as our service or the law changes. We will update the date at the top
        of this page, and for significant changes we will notify account holders by email or within the service before the
        changes take effect.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <p>
        For any question, request or complaint about this policy or your personal data, please write to{" "}
        <MailLink subject="Privacy" /> with the subject &ldquo;Privacy&rdquo;. We will acknowledge your message promptly and
        aim to resolve it within 30 days. This policy is governed by the laws of India.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          This Privacy Policy explains how GehnaFrame (&ldquo;GehnaFrame&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or
          &ldquo;our&rdquo;) collects, uses, shares and protects your personal data when you visit our website or use our AI
          jewellery photography service. By using GehnaFrame, you agree to the practices described here.
        </p>
      }
      summary={[
        "We collect only what we need to run the service: your account details, the photos you upload and the images we create for you.",
        "Your photos are private to your account. We never publish them, use them for advertising or sell your data.",
        "Payments are handled by Razorpay; we never see or store your card, UPI or bank details.",
        "You can ask us to access, correct or delete your data at any time.",
      ]}
      sections={sections}
    />
  );
}
