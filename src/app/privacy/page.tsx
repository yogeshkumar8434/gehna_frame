import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container } from "@/components/landing/primitives";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How GehnaFrame collects, uses and protects your personal data and the jewellery photos you upload.",
  alternates: { canonical: "/privacy" },
};

/**
 * Plain-language privacy policy describing what the app actually does.
 * Keep it in sync with the code (auth, storage, providers, analytics) and have
 * it reviewed by a legal adviser before relying on it.
 */
const LAST_UPDATED = "9 December 2026";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-obsidian/12 pt-10">
      <h2 id={id} className="font-display text-[1.85rem] leading-tight font-medium">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-[1rem] leading-relaxed text-ink-muted [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-obsidian [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

const mail = (
  <a href={`mailto:${site.email}`} className="font-medium text-obsidian underline decoration-champagne underline-offset-4">
    {site.email}
  </a>
);

export default function PrivacyPage() {
  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36 sm:pb-32">
        <Container className="max-w-3xl">
          <p className="eyebrow flex items-center gap-3 text-champagne-deep">
            <span aria-hidden className="h-px w-8 bg-champagne" />
            Legal
          </p>
          <h1 className="mt-6 font-display text-display-md font-medium">Privacy Policy</h1>
          <p className="mt-4 text-sm text-ink-muted">Last updated: {LAST_UPDATED}</p>
          <p className="mt-8 text-[1.05rem] leading-relaxed text-ink-muted">
            This policy explains what personal data {site.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) collects when you use{" "}
            {site.url.replace(/^https?:\/\//, "")}, why we collect it, who we share it with and the choices you have. We
            collect only what we need to run the service, and we never sell your data.
          </p>

          <div className="mt-12 space-y-10">
            <Section id="collect" title="1. What we collect">
              <ul>
                <li>
                  <strong>Account details</strong> — your name, email address and a securely hashed password. If you sign in
                  with Google, we receive your name, email address and profile picture from Google.
                </li>
                <li>
                  <strong>Sign-in sessions</strong> — a session cookie, plus the IP address and browser type of each session,
                  to keep you signed in and protect your account.
                </li>
                <li>
                  <strong>Photos you upload and images we create</strong> — your jewellery photos, the generated photographs,
                  and details about each run (the style you chose and the AI&rsquo;s description of the piece).
                </li>
                <li>
                  <strong>Credits and payments</strong> — your plan, credit balance and history, and payment references
                  (order, payment and subscription IDs, amounts and status). Card, UPI and bank details are entered on
                  Razorpay&rsquo;s checkout and are never seen or stored by us.
                </li>
                <li>
                  <strong>Messages you send us</strong> — your name, email and message when you use the contact form or write
                  to {mail}. For spam protection we store a one-way hash of your IP address with the message.
                </li>
                <li>
                  <strong>Website usage</strong> — anonymous, aggregated statistics such as pages visited, referring site,
                  browser and country. This uses no cookies and does not identify you.
                </li>
              </ul>
            </Section>

            <Section id="use" title="2. How we use it">
              <ul>
                <li>To create your account, sign you in and keep it secure (including email verification and password resets).</li>
                <li>To analyse your photo and create the jewellery photographs you ask for, and to let you view and download them.</li>
                <li>To process payments, add credits, manage subscriptions and refund credits when a photo can&rsquo;t be created.</li>
                <li>To send service emails, such as verification, password reset and low-credit reminders.</li>
                <li>To answer your questions and support requests.</li>
                <li>To prevent abuse and fraud, and to understand how the website is used so we can improve it.</li>
              </ul>
              <p>
                We do not use your photos to advertise, and we do not sell or rent your personal data. We do not publish your
                uploads or generated images anywhere; only you can access them through your account.
              </p>
            </Section>

            <Section id="share" title="3. Who we share it with">
              <p>We use trusted service providers who process data on our behalf, only for the purposes above:</p>
              <ul>
                <li>
                  <strong>Google (Gemini API)</strong> — your uploaded photo is sent to Google&rsquo;s Gemini models to analyse the
                  jewellery and generate the new photograph.
                </li>
                <li>
                  <strong>Amazon Web Services</strong> — secure storage of uploaded and generated images, and hosting of the
                  application.
                </li>
                <li>
                  <strong>MongoDB Atlas</strong> — our database for accounts, credits, payments records and generation history.
                </li>
                <li>
                  <strong>Razorpay</strong> — payment processing and subscriptions.
                </li>
                <li>
                  <strong>Resend</strong> — delivery of service emails.
                </li>
                <li>
                  <strong>Better Auth Infrastructure</strong> — account security and sign-in monitoring (account and
                  session activity).
                </li>
                <li>
                  <strong>Google sign-in</strong> — only if you choose to sign in with Google.
                </li>
                <li>
                  <strong>Umami</strong> — privacy-friendly, cookieless website analytics.
                </li>
                <li>
                  <strong>Cloudflare</strong> — network security and fast delivery of the website.
                </li>
              </ul>
              <p>
                We may also disclose information when required by law, or to protect the rights and safety of our users and
                {" "}{site.name}. Some providers store or process data outside India; we rely on their contractual and
                security commitments to protect it.
              </p>
            </Section>

            <Section id="cookies" title="4. Cookies">
              <p>
                We use only essential cookies needed to keep you signed in and to secure your session. We do not use
                advertising or cross-site tracking cookies, and our analytics are cookieless. Razorpay&rsquo;s checkout window may
                set its own cookies while you pay.
              </p>
            </Section>

            <Section id="retention" title="5. How long we keep it">
              <p>
                We keep your account data, images and history while your account is active, so you can return to your work.
                Payment records are kept for as long as tax and accounting laws require. Contact messages are kept for as long
                as needed to deal with your request. When you ask us to delete your account, we delete or anonymise your
                personal data and images, except what we must keep by law.
              </p>
            </Section>

            <Section id="security" title="6. Security">
              <p>
                Data is encrypted in transit (HTTPS). Images are stored privately and shown to you only through short-lived,
                signed links. Passwords are hashed, and access to our systems is restricted. No system is perfectly secure, but
                we work to protect your information and will act promptly if something goes wrong.
              </p>
            </Section>

            <Section id="rights" title="7. Your rights and choices">
              <p>
                Under India&rsquo;s Digital Personal Data Protection Act, 2023 and other applicable laws, you can ask us to:
              </p>
              <ul>
                <li>tell you what personal data we hold about you and how we use it;</li>
                <li>correct or update inaccurate data;</li>
                <li>delete your account, photos and personal data;</li>
                <li>withdraw consent where we rely on it (this won&rsquo;t affect what was done before).</li>
              </ul>
              <p>
                Email {mail} from the address linked to your account, or use the contact form and choose
                &ldquo;Privacy request&rdquo;. We may need to verify your identity before acting on a request. You can also cancel
                a subscription at any time from your billing page.
              </p>
            </Section>

            <Section id="children" title="8. Children">
              <p>
                {site.name} is a business tool and is not intended for anyone under 18. We do not knowingly collect personal
                data from children; if you believe a child has given us data, please contact us and we will delete it.
              </p>
            </Section>

            <Section id="changes" title="9. Changes to this policy">
              <p>
                We may update this policy as the service changes. We will change the date at the top, and for significant
                changes we will let account holders know by email or in the app.
              </p>
            </Section>

            <Section id="contact" title="10. Contact and grievances">
              <p>
                For any question, request or complaint about your personal data, write to {mail} with the subject
                &ldquo;Privacy&rdquo;. We will acknowledge your message and respond as soon as possible.
              </p>
            </Section>
          </div>
        </Container>
      </main>
      <Footer anchorBase="/" />
    </>
  );
}
