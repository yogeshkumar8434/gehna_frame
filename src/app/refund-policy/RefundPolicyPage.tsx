import type { Metadata } from "next";
import type { ReactNode } from "react";
import NextLink from "next/link";
import { LegalPage, MailLink, type LegalSection } from "@/components/legal/LegalPage";
import { site } from "@/content/site";
import { languageAlternates, localizedHref, OG_LOCALE, type Locale } from "@/i18n/config";
import { loadBillingConfig } from "@/lib/billing/config";

/**
 * Cancellation & refund policy, in English and Hindi (/refund-policy,
 * /hi/refund-policy). The English text prevails. Must match how billing works
 * (src/lib/billing): one-time credit packs, credits never expire, failed photos
 * refund their credit. Have it reviewed by a legal adviser.
 */

const PATH = "/refund-policy";
const link = "font-medium text-obsidian underline decoration-champagne underline-offset-4";

type PolicyText = {
  title: string;
  description: string;
  lastUpdated: string;
  intro: ReactNode;
  summary: ReactNode[];
  sections: LegalSection[];
};

const META: Record<Locale, { title: string; description: string }> = {
  en: {
    title: "Cancellation & Refund Policy",
    description:
      "GehnaFrame's refund policy for credit packs, including automatic credit returns for photos that can't be created and how to get help with a result.",
  },
  hi: {
    title: "कैंसलेशन और रिफ़ंड पॉलिसी",
    description:
      "GehnaFrame के क्रेडिट पैक की रिफ़ंड पॉलिसी: जो फ़ोटो नहीं बन पाती उसका क्रेडिट अपने आप वापस, और किसी नतीजे पर मदद कैसे पाएँ।",
  },
};

export function refundPolicyMetadata(locale: Locale): Metadata {
  const { title, description } = META[locale];
  const alternates = languageAlternates(PATH, locale);
  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      siteName: site.name,
      title: `${title} | ${site.name}`,
      description,
      url: `${site.url}${alternates.canonical}`,
      locale: OG_LOCALE[locale],
    },
  };
}

export function RefundPolicyPage({ locale }: { locale: Locale }) {
  const { plans, trial } = loadBillingConfig();
  const packs = [...(trial.enabled ? [locale === "hi" ? "ट्रायल" : "Trial"] : []), ...plans.map((p) => p.name)];
  const text = locale === "hi" ? hindi(packs) : english(packs);
  return (
    <LegalPage
      locale={locale}
      path={PATH}
      title={META[locale].title}
      lastUpdated={text.lastUpdated}
      intro={text.intro}
      summary={text.summary}
      sections={text.sections}
    />
  );
}

/** "A, B, C and D" / "A, B, C और D". */
function list(items: string[], and: string): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}

function english(packs: string[]): Omit<PolicyText, "title" | "description"> {
  return {
    lastUpdated: "13 December 2026",
    intro: (
      <p>
        This policy explains how payments and refunds work for GehnaFrame&rsquo;s credit packs. By making a purchase, you
        agree to this policy.
      </p>
    ),
    summary: [
      "All payments for credit packs are final and non-refundable.",
      "Credits never expire, so there is no rush to use them.",
      "If a photo can't be created because of a technical problem, its credit is returned to your account automatically.",
      "Not happy with a result? Contact us and our team will work with you on it.",
      "Duplicate or incorrect charges caused by a technical error are refunded after verification.",
    ],
    sections: [
      {
        id: "final",
        title: "All payments are final",
        body: (
          <>
            <p>
              GehnaFrame provides a digital service: credits are added to your account immediately after payment and can be
              used straight away. For this reason, <strong>all payments are final and non-refundable</strong>. This applies
              to:
            </p>
            <ul>
              <li>credit packs ({list(packs, "and")}), each a one-time payment;</li>
              <li>payments for any monthly subscription started before we moved to credit packs, including its renewals;</li>
              <li>unused credits.</li>
            </ul>
            <p>
              Please review the credit packs and our sample results before purchasing. If you have any questions before you
              buy, we are happy to help at <MailLink subject="Question before purchase" />.
            </p>
          </>
        ),
      },
      {
        id: "expiry",
        title: "Credits never expire",
        body: (
          <p>
            Credits from credit packs stay in your account until you use them. They do not expire, and there is no monthly
            fee. Credits are for use on GehnaFrame only and cannot be exchanged for money or transferred to another account.
          </p>
        ),
      },
      {
        id: "credits",
        title: "Automatic credit returns",
        body: (
          <p>
            If a photo cannot be created because of a technical problem on our side, the credit used for it is returned to
            your account automatically. You do not need to contact us for this; the returned credit appears in your credit
            history. Credits are returned to your GehnaFrame balance and are not exchanged for money.
          </p>
        ),
      },
      {
        id: "satisfaction",
        title: "Not happy with a result?",
        body: (
          <>
            <p>
              AI photography depends on the photo you start with, and occasionally a result may not meet your expectations.
              If that happens, we want to make it right. Write to us at <MailLink subject="Help with a result" /> or through
              our{" "}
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
              style, or re-running the photo. Any credits added in this way are at our discretion and do not create a right
              to a monetary refund.
            </p>
          </>
        ),
      },
      {
        id: "subscriptions",
        title: "Existing monthly subscriptions",
        body: (
          <p>
            We no longer sell monthly plans. If you have a monthly subscription that you started earlier, it continues on its
            existing terms until it ends. You can stop future renewals from your billing page at any time; you will not be
            charged again, and your plan stays active until the end of the period you have already paid for. Stopping renewal
            does not refund the current or any earlier billing period.
          </p>
        ),
      },
      {
        id: "errors",
        title: "Duplicate or incorrect charges",
        body: (
          <p>
            If you are charged more than once for the same purchase, or charged an incorrect amount because of a technical
            error, contact us within 7 days of the charge with your payment reference. After verifying the error, we will
            refund the excess amount to your original payment method. Refunds are processed through Razorpay and usually
            reach your account within 5 to 7 working days, depending on your bank.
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
    ],
  };
}

function hindi(packs: string[]): Omit<PolicyText, "title" | "description"> {
  return {
    lastUpdated: "13 दिसंबर 2026",
    intro: (
      <p>
        यह पॉलिसी बताती है कि GehnaFrame के क्रेडिट पैक के पेमेंट और रिफ़ंड कैसे काम करते हैं। खरीदारी करके आप इस पॉलिसी से
        सहमत होते हैं।
      </p>
    ),
    summary: [
      "क्रेडिट पैक के सभी पेमेंट अंतिम हैं और वापस नहीं होते (नॉन-रिफ़ंडेबल)।",
      "क्रेडिट कभी खत्म (एक्सपायर) नहीं होते, इसलिए उन्हें जल्दी इस्तेमाल करने की कोई ज़रूरत नहीं।",
      "अगर किसी तकनीकी दिक्कत से फ़ोटो नहीं बन पाती, तो उसका क्रेडिट अपने आप आपके अकाउंट में लौट आता है।",
      "किसी नतीजे से खुश नहीं हैं? हमसे संपर्क करें, हमारी टीम आपके साथ मिलकर उसे ठीक करेगी।",
      "तकनीकी गलती से दो बार या गलत रक़म कटने पर, जाँच के बाद पैसा वापस किया जाता है।",
    ],
    sections: [
      {
        id: "final",
        title: "सभी पेमेंट अंतिम हैं",
        body: (
          <>
            <p>
              GehnaFrame एक डिजिटल सेवा है: पेमेंट होते ही क्रेडिट आपके अकाउंट में जुड़ जाते हैं और तुरंत इस्तेमाल किए जा
              सकते हैं। इसलिए <strong>सभी पेमेंट अंतिम हैं और वापस नहीं होते</strong>। यह इन पर लागू होता है:
            </p>
            <ul>
              <li>क्रेडिट पैक ({list(packs, "और")}), जिनमें हर एक का एक बार का पेमेंट होता है;</li>
              <li>क्रेडिट पैक से पहले शुरू किए गए किसी भी मंथली सब्सक्रिप्शन के पेमेंट, उसके रिन्यूअल समेत;</li>
              <li>बचे हुए, बिना इस्तेमाल किए क्रेडिट।</li>
            </ul>
            <p>
              खरीदने से पहले कृपया क्रेडिट पैक और हमारे सैंपल नतीजे देख लें। खरीदने से पहले कोई सवाल हो, तो हमें{" "}
              <MailLink subject="Question before purchase" /> पर लिखें, हमें मदद करके खुशी होगी।
            </p>
          </>
        ),
      },
      {
        id: "expiry",
        title: "क्रेडिट कभी खत्म नहीं होते",
        body: (
          <p>
            क्रेडिट पैक के क्रेडिट तब तक आपके अकाउंट में रहते हैं जब तक आप उन्हें इस्तेमाल न करें। वे एक्सपायर नहीं होते, और
            कोई मंथली फ़ीस नहीं है। क्रेडिट सिर्फ़ GehnaFrame पर इस्तेमाल के लिए हैं; इन्हें पैसों में नहीं बदला जा सकता और
            किसी दूसरे अकाउंट में ट्रांसफ़र नहीं किया जा सकता।
          </p>
        ),
      },
      {
        id: "credits",
        title: "क्रेडिट अपने आप वापस",
        body: (
          <p>
            अगर हमारी तरफ़ की किसी तकनीकी दिक्कत से कोई फ़ोटो नहीं बन पाती, तो उसमें लगा क्रेडिट अपने आप आपके अकाउंट में लौट
            आता है। इसके लिए आपको हमसे संपर्क करने की ज़रूरत नहीं; लौटा हुआ क्रेडिट आपकी क्रेडिट हिस्ट्री में दिखता है। क्रेडिट
            आपके GehnaFrame बैलेंस में लौटते हैं, पैसों में नहीं बदले जाते।
          </p>
        ),
      },
      {
        id: "satisfaction",
        title: "किसी नतीजे से खुश नहीं हैं?",
        body: (
          <>
            <p>
              AI फ़ोटोग्राफ़ी इस बात पर निर्भर करती है कि शुरुआत में आपने कैसी फ़ोटो दी, और कभी-कभी नतीजा आपकी उम्मीद जैसा नहीं
              होता। ऐसा हो, तो हम उसे ठीक करना चाहते हैं। हमें <MailLink subject="Help with a result" /> पर या हमारे{" "}
              <NextLink href={localizedHref("/contact", "hi")} className={link}>
                संपर्क फ़ॉर्म
              </NextLink>{" "}
              से लिखें, और साथ में बताएँ:
            </p>
            <ul>
              <li>आपके अकाउंट का ईमेल पता;</li>
              <li>फ़ोटो की तारीख और इस्तेमाल किया गया स्टाइल;</li>
              <li>क्या गलत हुआ, उसका छोटा-सा विवरण।</li>
            </ul>
            <p>
              हमारी टीम आपकी रिक्वेस्ट देखेगी और आपके साथ मिलकर हल निकालेगी, जैसे बेहतर फ़ोटो या स्टाइल की सलाह देना, या फ़ोटो
              दोबारा बनाना। इस तरह जोड़े गए क्रेडिट हमारे विवेक पर हैं, और इनसे पैसे वापस पाने का कोई अधिकार नहीं बनता।
            </p>
          </>
        ),
      },
      {
        id: "subscriptions",
        title: "पहले से चल रहे मंथली सब्सक्रिप्शन",
        body: (
          <p>
            अब हम मंथली प्लान नहीं बेचते। अगर आपने पहले कोई मंथली सब्सक्रिप्शन शुरू किया था, तो वह अपनी मौजूदा शर्तों पर खत्म
            होने तक चलता रहेगा। आप कभी भी अपने बिलिंग पेज से आगे के रिन्यूअल रोक सकते हैं; आपसे फिर से पैसे नहीं कटेंगे, और
            आपका प्लान उस अवधि के आख़िर तक चालू रहेगा जिसका पेमेंट आप कर चुके हैं। रिन्यूअल रोकने पर मौजूदा या पिछली किसी भी
            अवधि का पैसा वापस नहीं होता।
          </p>
        ),
      },
      {
        id: "errors",
        title: "दो बार या गलत रक़म कटना",
        body: (
          <p>
            अगर एक ही खरीदारी के लिए आपसे एक से ज़्यादा बार पैसे कटे हैं, या किसी तकनीकी गलती से गलत रक़म कटी है, तो पेमेंट के
            7 दिनों के अंदर अपने पेमेंट रेफ़रेंस के साथ हमसे संपर्क करें। गलती की जाँच के बाद हम ज़्यादा कटी रक़म आपके उसी पेमेंट
            तरीक़े में वापस कर देंगे। रिफ़ंड Razorpay से होते हैं और आमतौर पर आपके बैंक के हिसाब से 5 से 7 कामकाजी दिनों में
            आपके खाते में पहुँच जाते हैं।
          </p>
        ),
      },
      {
        id: "chargebacks",
        title: "चार्जबैक",
        body: (
          <p>
            अगर किसी पेमेंट को लेकर आपकी कोई चिंता है, तो कृपया पहले हमसे संपर्क करें ताकि हम जल्दी हल निकाल सकें। किसी सही
            पेमेंट पर अपने बैंक में विवाद (डिस्प्यूट) करने पर, जाँच पूरी होने तक आपका अकाउंट रोका जा सकता है।
          </p>
        ),
      },
      {
        id: "contact",
        title: "हमसे संपर्क करें",
        body: (
          <p>
            इस पॉलिसी या किसी पेमेंट के बारे में कोई भी सवाल हो, तो <MailLink subject="Billing" /> पर &ldquo;Billing&rdquo; विषय
            के साथ ईमेल करें। यह पॉलिसी भारत के कानूनों के तहत है।
          </p>
        ),
      },
    ],
  };
}
