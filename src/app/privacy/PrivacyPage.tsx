import type { Metadata } from "next";
import type { ReactNode } from "react";
import NextLink from "next/link";
import { LegalPage, MailLink, type LegalSection } from "@/components/legal/LegalPage";
import { AnalyticsPreferences } from "@/components/analytics/AnalyticsPreferences";
import { site } from "@/content/site";
import { languageAlternates, localizedHref, OG_LOCALE, type Locale } from "@/i18n/config";

/**
 * Plain-language privacy policy describing what the app actually does, in
 * English and Hindi (/privacy, /hi/privacy). The English text prevails; keep
 * both in sync with the code (auth, onboarding, storage, providers, analytics).
 * It should be reviewed by a qualified legal adviser before being relied on.
 */

const PATH = "/privacy";
const link = "font-medium text-obsidian underline decoration-champagne underline-offset-4";

type PolicyText = {
  title: string;
  description: string;
  lastUpdated: string;
  intro: ReactNode;
  summary: ReactNode[];
  sections: LegalSection[];
};

export function privacyMetadata(locale: Locale): Metadata {
  const { title, description } = content(locale);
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

export function PrivacyPage({ locale }: { locale: Locale }) {
  const text = content(locale);
  return (
    <LegalPage
      locale={locale}
      path={PATH}
      title={text.title}
      lastUpdated={text.lastUpdated}
      intro={text.intro}
      summary={text.summary}
      sections={text.sections}
    />
  );
}

function content(locale: Locale): PolicyText {
  return locale === "hi" ? hindi() : english();
}

function english(): PolicyText {
  return {
    title: "Privacy Policy",
    description:
      "How GehnaFrame collects, uses, stores and protects your personal data and the jewellery photos you upload, and the rights you have under Indian law.",
    lastUpdated: "25 December 2026",
    intro: (
      <p>
        This Privacy Policy explains how GehnaFrame (&ldquo;GehnaFrame&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo; or
        &ldquo;our&rdquo;) collects, uses, shares and protects your personal data when you visit our website or use our AI
        jewellery photography service. By using GehnaFrame, you agree to the practices described here.
      </p>
    ),
    summary: [
      "We collect only what we need to run the service: your account and business details, the photos you upload and the images we create for you.",
      "Your photos and logo are private. Only you and authorised GehnaFrame team members can see them. We never publish them, use them for advertising or sell your data.",
      "Payments are handled by Razorpay; we never see or store your card, UPI or bank details.",
      "You can ask us to access, correct or delete your data at any time.",
    ],
    sections: [
      {
        id: "collect",
        title: "Information we collect",
        body: (
          <>
            <p>We collect only the information we need to provide and protect the service:</p>
            <ul>
              <li>
                <strong>Account information:</strong> your name, email address and password (stored only as a secure,
                one-way hash). If you choose to sign in with Google, Google shares your name, email address and profile
                picture with us.
              </li>
              <li>
                <strong>Business profile:</strong> when you first sign in, we ask for your shop or business name, mobile
                number and state. You can also add your city or address and upload your shop logo. Your logo is stored
                privately in your account.
              </li>
              <li>
                <strong>Your photos and creations:</strong> the jewellery photos you upload, the photographs we generate for
                you, and details of each request, such as the style you selected and the AI&rsquo;s description of the piece.
              </li>
              <li>
                <strong>Purchases and credits:</strong> the credit packs you buy (and any monthly subscription you started
                before we moved to credit packs), your credit balance and history, and payment references such as order,
                payment and subscription IDs, amounts and status. Card, UPI and bank details are entered directly on our
                payment partner Razorpay&rsquo;s secure checkout and are never seen or stored by us.
              </li>
              <li>
                <strong>Security information:</strong> for each sign-in session, the IP address and browser type, used to
                keep your account secure and detect misuse.
              </li>
              <li>
                <strong>Messages:</strong> your name, email address and message when you contact us, and your phone number
                if you ask us to call you. To protect our forms from spam, we store a one-way hash of your IP address, not
                the address itself.
              </li>
              <li>
                <strong>Website and product usage:</strong> pages viewed, referring website and campaign, browser, device
                type, approximate country, the buttons and features you use, page performance and errors. To improve the site
                we may also record anonymised replays of how pages are used (clicks, scrolling and navigation). Everything you
                type into forms is hidden, and your photos, account details and payment information are never recorded. When
                you are signed in, this is linked to your account by an internal id, never your name or email. You can switch
                this off at any time (see <a href="#cookies">Cookies and analytics</a>).
              </li>
            </ul>
            <p>
              We do not collect sensitive personal data such as health, biometric or government identity information, and
              we ask that you do not upload it.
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
              <li>To set up your business profile and know which shop or business we are working with.</li>
              <li>To analyse the jewellery in your photos and generate the photographs you request, and to let you view and download them.</li>
              <li>
                If you upload a logo, to place it in the bottom-right corner of the photos you create. You can turn the logo
                off for any photo.
              </li>
              <li>
                To process payments, add and track credits, manage existing subscriptions, and return credits when a photo
                cannot be created. We pass your mobile number to Razorpay to fill it in for you at checkout.
              </li>
              <li>To send essential service emails, such as verification, password reset, payment and low-credit notices.</li>
              <li>To respond to your questions and support requests.</li>
              <li>To keep the service secure, prevent fraud and abuse, and meet our legal obligations.</li>
              <li>To understand, in aggregate, how the website is used so that we can improve it.</li>
            </ul>
            <p>
              We do not sell or rent your personal data. We do not use your photos or logo for advertising, and we never
              publish your uploads or generated images. They are visible to you through your account, and to authorised
              GehnaFrame team members when needed to give support, check and improve photo quality, or prevent misuse.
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
            consent you give when you create an account and use the service, and for legitimate uses permitted by law, such
            as completing a purchase you request, preventing fraud and complying with legal obligations. You can withdraw
            your consent at any time (see &ldquo;Your rights&rdquo;); this does not affect processing carried out before you
            withdraw it.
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
              <li>payment processing (Razorpay), which receives your mobile number to fill in the checkout;</li>
              <li>email delivery and account security;</li>
              <li>product analytics, error monitoring and network protection (PostHog);</li>
            </ul>
            <p>
              If you choose to sign in with Google, Google processes that sign-in under its own privacy policy. We may also
              disclose information if required by law, court order or a government authority, or where necessary to protect
              the rights, property or safety of our users, the public or GehnaFrame.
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
            providers that apply strong security and confidentiality commitments, and we transfer data only as permitted
            under Indian law.
          </p>
        ),
      },
      {
        id: "retention",
        title: "How long we keep information",
        body: (
          <ul>
            <li>
              <strong>Account data, business profile, logo, photos and history:</strong> for as long as your account is
              active, so you can return to your work.
            </li>
            <li>
              <strong>Payment and billing records:</strong> for as long as required by tax and accounting laws.
            </li>
            <li>
              <strong>Messages:</strong> for as long as needed to handle your request and any follow-up.
            </li>
            <li>
              <strong>After account deletion:</strong> we delete or anonymise your personal data and images, except for
              records we are legally required to keep.
            </li>
          </ul>
        ),
      },
      {
        id: "security",
        title: "How we protect information",
        body: (
          <p>
            All data is encrypted in transit using HTTPS. Your photos and logo are stored privately and are shown only
            through short-lived, signed links, to you and to authorised GehnaFrame team members. Passwords are stored as one-way hashes, and access to our systems is
            restricted to what is needed to run the service. No method of storage or transmission is completely secure, but
            we work to protect your information and will act promptly, including notifying you and the authorities where
            required, if a security incident affects your data.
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
              To make a request, email <MailLink subject="Privacy request" /> from the email address linked to your account,
              or use our{" "}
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
              We use essential cookies, which keep you signed in and secure your session, a cookie that remembers the
              language you chose, and first-party analytics cookies and local storage (PostHog) to understand how the site is
              used and to find errors. We do not use advertising or cross-site tracking cookies. If your browser sends a Do
              Not Track or Global Privacy Control signal, analytics stay off unless you turn them on. The payment window
              provided by our payment partner may set its own cookies while you complete a payment.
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
            from children. If you believe a child has provided us with personal data, please contact us and we will delete
            it.
          </p>
        ),
      },
      {
        id: "changes",
        title: "Changes to this policy",
        body: (
          <p>
            We may update this policy from time to time as our service or the law changes. We will update the date at the
            top of this page, and for significant changes we will notify account holders by email or within the service
            before the changes take effect.
          </p>
        ),
      },
      {
        id: "contact",
        title: "Contact us",
        body: (
          <p>
            For any question, request or complaint about this policy or your personal data, please write to{" "}
            <MailLink subject="Privacy" /> with the subject &ldquo;Privacy&rdquo;. We will acknowledge your message promptly
            and aim to resolve it within 30 days. This policy is governed by the laws of India.
          </p>
        ),
      },
    ],
  };
}

function hindi(): PolicyText {
  return {
    title: "प्राइवेसी पॉलिसी",
    description:
      "GehnaFrame आपकी निजी जानकारी और आपकी अपलोड की गई ज्वेलरी फ़ोटो को कैसे इकट्ठा करता है, इस्तेमाल करता है, रखता है और सुरक्षित रखता है, और भारतीय कानून के तहत आपके क्या अधिकार हैं।",
    lastUpdated: "25 दिसंबर 2026",
    intro: (
      <p>
        यह प्राइवेसी पॉलिसी बताती है कि जब आप हमारी वेबसाइट पर आते हैं या हमारी AI ज्वेलरी फ़ोटोग्राफ़ी सेवा इस्तेमाल करते
        हैं, तो GehnaFrame (&ldquo;GehnaFrame&rdquo;, &ldquo;हम&rdquo; या &ldquo;हमारा&rdquo;) आपकी निजी जानकारी कैसे
        इकट्ठा करता है, इस्तेमाल करता है, किसके साथ साझा करता है और कैसे सुरक्षित रखता है। GehnaFrame इस्तेमाल करके आप यहाँ
        बताए गए तरीक़ों से सहमत होते हैं।
      </p>
    ),
    summary: [
      "हम सिर्फ़ वही जानकारी लेते हैं जो सेवा चलाने के लिए ज़रूरी है: आपके अकाउंट और बिज़नेस की जानकारी, आपकी अपलोड की गई फ़ोटो और हमारी बनाई फ़ोटो।",
      "आपकी फ़ोटो और लोगो प्राइवेट हैं। इन्हें सिर्फ़ आप और GehnaFrame टीम के अधिकृत सदस्य देख सकते हैं। हम उन्हें कभी पब्लिश नहीं करते, विज्ञापन में इस्तेमाल नहीं करते और आपका डेटा नहीं बेचते।",
      "पेमेंट Razorpay से होता है; हम आपके कार्ड, UPI या बैंक की जानकारी न देखते हैं, न रखते हैं।",
      "आप कभी भी अपना डेटा देखने, सुधारने या मिटाने के लिए कह सकते हैं।",
    ],
    sections: [
      {
        id: "collect",
        title: "हम कौन-सी जानकारी लेते हैं",
        body: (
          <>
            <p>हम सिर्फ़ वही जानकारी लेते हैं जो सेवा देने और उसे सुरक्षित रखने के लिए ज़रूरी है:</p>
            <ul>
              <li>
                <strong>अकाउंट की जानकारी:</strong> आपका नाम, ईमेल पता और पासवर्ड (पासवर्ड सिर्फ़ सुरक्षित, एक-तरफ़ा हैश के
                रूप में रखा जाता है)। अगर आप Google से साइन इन करते हैं, तो Google आपका नाम, ईमेल पता और प्रोफ़ाइल फ़ोटो हमें
                देता है।
              </li>
              <li>
                <strong>बिज़नेस प्रोफ़ाइल:</strong> पहली बार साइन इन करने पर हम आपकी दुकान या बिज़नेस का नाम, मोबाइल नंबर और
                राज्य पूछते हैं। आप चाहें तो अपना शहर या पता भी जोड़ सकते हैं और अपनी दुकान का लोगो अपलोड कर सकते हैं। आपका
                लोगो आपके अकाउंट में प्राइवेट रखा जाता है।
              </li>
              <li>
                <strong>आपकी फ़ोटो और बनाई गई फ़ोटो:</strong> आपकी अपलोड की गई ज्वेलरी फ़ोटो, हमारी बनाई फ़ोटो, और हर
                रिक्वेस्ट की जानकारी, जैसे आपका चुना हुआ स्टाइल और AI का लिखा पीस का विवरण।
              </li>
              <li>
                <strong>खरीदारी और क्रेडिट:</strong> आपके खरीदे गए क्रेडिट पैक (और क्रेडिट पैक से पहले शुरू किया गया कोई
                मंथली सब्सक्रिप्शन), आपका क्रेडिट बैलेंस और हिस्ट्री, और पेमेंट की जानकारी जैसे ऑर्डर, पेमेंट और सब्सक्रिप्शन
                ID, रक़म और स्टेटस। कार्ड, UPI और बैंक की जानकारी आप सीधे हमारे पेमेंट पार्टनर Razorpay के सुरक्षित चेकआउट
                पर डालते हैं, हम उसे न कभी देखते हैं, न रखते हैं।
              </li>
              <li>
                <strong>सुरक्षा की जानकारी:</strong> हर साइन-इन सेशन का IP पता और ब्राउज़र का प्रकार, ताकि आपका अकाउंट
                सुरक्षित रहे और गलत इस्तेमाल पकड़ा जा सके।
              </li>
              <li>
                <strong>संदेश:</strong> जब आप हमसे संपर्क करते हैं तो आपका नाम, ईमेल पता और संदेश, और अगर आप कॉल के लिए
                कहते हैं तो आपका फ़ोन नंबर। फ़ॉर्म को स्पैम से बचाने के लिए हम आपके IP पते का एक-तरफ़ा हैश रखते हैं, असली पता
                नहीं।
              </li>
              <li>
                <strong>वेबसाइट और प्रोडक्ट का इस्तेमाल:</strong> देखे गए पेज, किस वेबसाइट या कैंपेन से आए, ब्राउज़र,
                डिवाइस का प्रकार, अनुमानित देश, आप कौन-से बटन और फ़ीचर इस्तेमाल करते हैं, पेज की स्पीड और एरर। साइट को बेहतर
                बनाने के लिए हम पेज के इस्तेमाल की बिना पहचान वाली रिकॉर्डिंग (क्लिक, स्क्रॉल और नेविगेशन) भी कर सकते हैं।
                फ़ॉर्म में आप जो भी लिखते हैं वह छिपा रहता है, और आपकी फ़ोटो, अकाउंट और पेमेंट की जानकारी कभी रिकॉर्ड नहीं
                होती। साइन इन होने पर यह जानकारी एक अंदरूनी ID से आपके अकाउंट से जुड़ती है, आपके नाम या ईमेल से कभी नहीं।
                आप इसे कभी भी बंद कर सकते हैं (देखें <a href="#cookies">कुकीज़ और एनालिटिक्स</a>)।
              </li>
            </ul>
            <p>
              हम सेहत, बायोमेट्रिक या सरकारी पहचान पत्र जैसी संवेदनशील निजी जानकारी नहीं लेते, और आपसे अनुरोध है कि ऐसी
              जानकारी अपलोड न करें।
            </p>
          </>
        ),
      },
      {
        id: "use",
        title: "हम आपकी जानकारी का इस्तेमाल कैसे करते हैं",
        body: (
          <>
            <ul>
              <li>आपका अकाउंट बनाने और संभालने, आपका ईमेल पता वेरिफ़ाई करने और पासवर्ड रीसेट करने देने के लिए।</li>
              <li>आपकी बिज़नेस प्रोफ़ाइल बनाने और यह जानने के लिए कि हम किस दुकान या बिज़नेस के साथ काम कर रहे हैं।</li>
              <li>आपकी फ़ोटो में ज्वेलरी को समझने, आपकी माँगी गई फ़ोटो बनाने, और उन्हें देखने व डाउनलोड करने देने के लिए।</li>
              <li>
                अगर आप लोगो अपलोड करते हैं, तो उसे आपकी बनाई फ़ोटो के नीचे दाएँ कोने में लगाने के लिए। आप किसी भी फ़ोटो पर
                लोगो बंद कर सकते हैं।
              </li>
              <li>
                पेमेंट लेने, क्रेडिट जोड़ने और उनका हिसाब रखने, पहले से चल रहे सब्सक्रिप्शन संभालने, और फ़ोटो न बनने पर
                क्रेडिट लौटाने के लिए। चेकआउट पर आपका मोबाइल नंबर अपने आप भरने के लिए हम उसे Razorpay को भेजते हैं।
              </li>
              <li>ज़रूरी सर्विस ईमेल भेजने के लिए, जैसे वेरिफ़िकेशन, पासवर्ड रीसेट, पेमेंट और कम क्रेडिट की सूचना।</li>
              <li>आपके सवालों और मदद की रिक्वेस्ट का जवाब देने के लिए।</li>
              <li>सेवा को सुरक्षित रखने, धोखाधड़ी और गलत इस्तेमाल रोकने, और कानूनी ज़िम्मेदारियाँ पूरी करने के लिए।</li>
              <li>कुल मिलाकर यह समझने के लिए कि वेबसाइट कैसे इस्तेमाल होती है, ताकि हम उसे बेहतर बना सकें।</li>
            </ul>
            <p>
              हम आपका निजी डेटा न बेचते हैं, न किराए पर देते हैं। हम आपकी फ़ोटो या लोगो विज्ञापन में इस्तेमाल नहीं करते, और
              आपकी अपलोड या बनाई गई फ़ोटो कभी पब्लिश नहीं करते। वे आपके अकाउंट में आपको दिखती हैं, और मदद
              देने, फ़ोटो की क्वालिटी जाँचने व बेहतर बनाने या गलत इस्तेमाल रोकने के लिए ज़रूरत पड़ने पर GehnaFrame टीम के अधिकृत सदस्यों को।
            </p>
          </>
        ),
      },
      {
        id: "basis",
        title: "जानकारी इस्तेमाल करने का कानूनी आधार",
        body: (
          <p>
            हम भारत के डिजिटल पर्सनल डेटा प्रोटेक्शन एक्ट, 2023 के तहत आपका निजी डेटा इस्तेमाल करते हैं। इसका आधार वह सहमति
            है जो आप अकाउंट बनाते और सेवा इस्तेमाल करते समय देते हैं, और कानून में दी गई जायज़ ज़रूरतें, जैसे आपकी माँगी
            खरीदारी पूरी करना, धोखाधड़ी रोकना और कानूनी ज़िम्मेदारियाँ निभाना। आप कभी भी अपनी सहमति वापस ले सकते हैं (देखें
            &ldquo;आपके अधिकार&rdquo;); इससे सहमति वापस लेने से पहले हुए इस्तेमाल पर कोई असर नहीं पड़ता।
          </p>
        ),
      },
      {
        id: "share",
        title: "हम जानकारी किसके साथ साझा करते हैं",
        body: (
          <>
            <p>
              हम निजी डेटा सिर्फ़ ध्यान से चुने गए सर्विस प्रोवाइडर्स के साथ साझा करते हैं, जो कॉन्ट्रैक्ट के तहत हमारी ओर से
              और सिर्फ़ इस पॉलिसी में बताए कामों के लिए उसे इस्तेमाल करते हैं। इनमें ये सेवाएँ देने वाले शामिल हैं:
            </p>
            <ul>
              <li>क्लाउड होस्टिंग, सुरक्षित फ़ाइल स्टोरेज और डेटाबेस;</li>
              <li>AI से फ़ोटो की जाँच और फ़ोटो बनाना, जिन्हें आपकी फ़ोटो बनाने के लिए आपकी अपलोड की गई फ़ोटो मिलती हैं;</li>
              <li>पेमेंट प्रोसेसिंग (Razorpay), जिसे चेकआउट भरने के लिए आपका मोबाइल नंबर मिलता है;</li>
              <li>ईमेल भेजना और अकाउंट की सुरक्षा;</li>
              <li>प्रोडक्ट एनालिटिक्स, एरर मॉनिटरिंग और नेटवर्क सुरक्षा (PostHog);</li>
            </ul>
            <p>
              अगर आप Google से साइन इन करते हैं, तो Google उस साइन-इन को अपनी प्राइवेसी पॉलिसी के तहत प्रोसेस करता है। कानून,
              अदालत के आदेश या किसी सरकारी अधिकारी के कहने पर, या हमारे यूज़र्स, आम लोगों या GehnaFrame के अधिकारों, संपत्ति
              या सुरक्षा की रक्षा के लिए ज़रूरी होने पर, हम जानकारी दे सकते हैं।
            </p>
          </>
        ),
      },
      {
        id: "transfers",
        title: "भारत के बाहर डेटा भेजना",
        body: (
          <p>
            हमारे कुछ सर्विस प्रोवाइडर भारत के बाहर के सर्वर पर डेटा रखते या प्रोसेस करते हैं। ऐसे में हम उन्हीं प्रोवाइडर्स को
            चुनते हैं जो सुरक्षा और गोपनीयता का पक्का ध्यान रखते हैं, और डेटा सिर्फ़ उतना ही भेजते हैं जितना भारतीय कानून में
            मंज़ूर है।
          </p>
        ),
      },
      {
        id: "retention",
        title: "हम जानकारी कितने समय तक रखते हैं",
        body: (
          <ul>
            <li>
              <strong>अकाउंट डेटा, बिज़नेस प्रोफ़ाइल, लोगो, फ़ोटो और हिस्ट्री:</strong> जब तक आपका अकाउंट चालू है, ताकि आप
              अपना काम फिर से देख सकें।
            </li>
            <li>
              <strong>पेमेंट और बिलिंग रिकॉर्ड:</strong> जितने समय तक टैक्स और अकाउंटिंग कानून में ज़रूरी है।
            </li>
            <li>
              <strong>संदेश:</strong> जब तक आपकी रिक्वेस्ट और उससे जुड़ी बातचीत पूरी करने के लिए ज़रूरी है।
            </li>
            <li>
              <strong>अकाउंट डिलीट होने के बाद:</strong> हम आपका निजी डेटा और फ़ोटो मिटा देते हैं या उनकी पहचान हटा देते हैं,
              सिवाय उन रिकॉर्ड के जिन्हें कानूनन रखना ज़रूरी है।
            </li>
          </ul>
        ),
      },
      {
        id: "security",
        title: "हम जानकारी को कैसे सुरक्षित रखते हैं",
        body: (
          <p>
            सारा डेटा HTTPS से एन्क्रिप्ट होकर भेजा जाता है। आपकी फ़ोटो और लोगो प्राइवेट रखे जाते हैं और सिर्फ़ थोड़े समय
            चलने वाले, साइन किए हुए लिंक से आपको और GehnaFrame टीम के अधिकृत सदस्यों को दिखाए जाते हैं। पासवर्ड एक-तरफ़ा हैश के रूप में रखे जाते हैं, और हमारे सिस्टम तक
            पहुँच सिर्फ़ उतनी है जितनी सेवा चलाने के लिए ज़रूरी है। स्टोरेज या डेटा भेजने का कोई भी तरीक़ा पूरी तरह सुरक्षित
            नहीं होता, लेकिन हम आपकी जानकारी बचाने के लिए काम करते हैं। अगर कोई सुरक्षा घटना आपके डेटा पर असर डालती है, तो हम
            तुरंत कदम उठाएँगे, और जहाँ ज़रूरी हो आपको और संबंधित अधिकारियों को सूचना देंगे।
          </p>
        ),
      },
      {
        id: "rights",
        title: "आपके अधिकार",
        body: (
          <>
            <p>लागू कानून के तहत आपको ये अधिकार हैं:</p>
            <ul>
              <li>हमारे पास आपकी जो निजी जानकारी है और हम उसे कैसे इस्तेमाल करते हैं, उसका सार माँगना;</li>
              <li>गलत या अधूरी जानकारी को ठीक या अपडेट करवाना;</li>
              <li>अपना अकाउंट, फ़ोटो और निजी डेटा मिटवाना;</li>
              <li>आगे इस्तेमाल के लिए अपनी सहमति वापस लेना;</li>
              <li>मृत्यु या असमर्थता की स्थिति में अपनी ओर से इन अधिकारों का इस्तेमाल करने के लिए किसी और व्यक्ति को नामित करना;</li>
              <li>आपके डेटा के इस्तेमाल के बारे में हमसे सवाल या शिकायत करना।</li>
            </ul>
            <p>
              रिक्वेस्ट करने के लिए अपने अकाउंट वाले ईमेल पते से <MailLink subject="Privacy request" /> पर ईमेल करें, या हमारा{" "}
              <NextLink href={localizedHref("/contact", "hi")} className={link}>
                संपर्क फ़ॉर्म
              </NextLink>{" "}
              भरें और &ldquo;प्राइवेसी से जुड़ी रिक्वेस्ट&rdquo; चुनें। किसी रिक्वेस्ट पर काम करने से पहले हमें आपकी पहचान
              वेरिफ़ाई करनी पड़ सकती है।
            </p>
          </>
        ),
      },
      {
        id: "cookies",
        title: "कुकीज़ और एनालिटिक्स",
        body: (
          <>
            <p>
              हम ज़रूरी कुकीज़ इस्तेमाल करते हैं, जो आपको साइन इन रखती हैं और आपका सेशन सुरक्षित रखती हैं; एक कुकी जो आपकी चुनी
              हुई भाषा याद रखती है; और अपनी एनालिटिक्स कुकीज़ और लोकल स्टोरेज (PostHog), ताकि समझ सकें कि साइट कैसे इस्तेमाल
              होती है और एरर ढूँढ सकें। हम विज्ञापन वाली या दूसरी साइटों पर ट्रैक करने वाली कुकीज़ इस्तेमाल नहीं करते। अगर आपका
              ब्राउज़र Do Not Track या Global Privacy Control सिग्नल भेजता है, तो एनालिटिक्स तब तक बंद रहते हैं जब तक आप उन्हें
              खुद चालू न करें। पेमेंट करते समय हमारे पेमेंट पार्टनर की पेमेंट विंडो अपनी कुकीज़ लगा सकती है।
            </p>
            <AnalyticsPreferences />
          </>
        ),
      },
      {
        id: "children",
        title: "बच्चे",
        body: (
          <p>
            GehnaFrame 18 साल और उससे ज़्यादा उम्र के लोगों के लिए एक बिज़नेस सेवा है। हम जानबूझकर बच्चों की निजी जानकारी नहीं
            लेते। अगर आपको लगता है कि किसी बच्चे ने हमें निजी जानकारी दी है, तो कृपया हमसे संपर्क करें, हम उसे मिटा देंगे।
          </p>
        ),
      },
      {
        id: "changes",
        title: "इस पॉलिसी में बदलाव",
        body: (
          <p>
            हमारी सेवा या कानून बदलने पर हम समय-समय पर यह पॉलिसी अपडेट कर सकते हैं। हम इस पेज के ऊपर की तारीख बदल देंगे, और
            बड़े बदलावों से पहले अकाउंट वालों को ईमेल या सेवा के अंदर सूचना देंगे।
          </p>
        ),
      },
      {
        id: "contact",
        title: "हमसे संपर्क करें",
        body: (
          <p>
            इस पॉलिसी या अपने निजी डेटा के बारे में किसी भी सवाल, रिक्वेस्ट या शिकायत के लिए <MailLink subject="Privacy" /> पर
            &ldquo;Privacy&rdquo; विषय के साथ लिखें। हम जल्द ही आपका संदेश मिलने की पुष्टि करेंगे और 30 दिनों के अंदर हल करने की
            कोशिश करेंगे। यह पॉलिसी भारत के कानूनों के तहत है।
          </p>
        ),
      },
    ],
  };
}
