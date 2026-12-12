import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { Noto_Sans_Devanagari } from "next/font/google";
import { Check, Clock, IndianRupee, RotateCcw, ScanEye, Sparkles } from "lucide-react";
import { ComparisonSlider } from "@/components/landing/ComparisonSlider";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container, CtaLink } from "@/components/landing/primitives";
import { comparisonPairs } from "@/content/landing";
import { showcasePairs } from "@/content/media";
import { site } from "@/content/site";
import { STYLE_PREVIEWS } from "@/content/style-previews";
import { STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import { loadBillingConfig, pricePerPhoto, type PlanId } from "@/lib/billing/config";
import { trackAttrs } from "@/lib/posthog/events";

/** Body font with Devanagari glyphs (Manrope has none). Only this page loads it. */
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const TITLE = "AI ज्वेलरी फ़ोटोग्राफ़ी: मोबाइल फ़ोटो से स्टूडियो जैसी फ़ोटो";
const DESCRIPTION =
  "अपनी ज्वेलरी की मोबाइल फ़ोटो अपलोड कीजिए और लगभग एक मिनट में मॉडल या प्रोडक्ट वाली स्टूडियो जैसी फ़ोटो पाइए। ज्वेलर्स और ऑनलाइन सेलर्स के लिए।";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${site.name}` },
  description: DESCRIPTION,
  alternates: { canonical: "/hi", languages: { "en-IN": "/", "hi-IN": "/hi", "x-default": "/" } },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${site.url}/hi`, locale: "hi_IN" },
};

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const STEPS = [
  { title: "फ़ोटो अपलोड करें", body: "अपनी ज्वेलरी की साफ़ फ़ोटो मोबाइल से खींचिए और अपलोड कीजिए। एक फ़ोटो में एक ही पीस या एक सेट रखें।" },
  { title: "स्टाइल चुनें", body: "छह में से कोई एक स्टाइल चुनिए, जैसे रॉयल राजस्थान, ब्राइडल या सिर्फ़ प्रोडक्ट वाली फ़ोटो।" },
  { title: "फ़ोटो डाउनलोड करें", body: "लगभग एक मिनट में नई फ़ोटो तैयार। अपनी असली फ़ोटो से मिलाकर देखिए, फिर डाउनलोड कीजिए।" },
];

const STYLES_HI: Record<StyleId, { name: string; body: string }> = {
  modern_elegant: { name: "मॉडर्न एलिगेंट", body: "साफ़ रोशनी और हल्के रंग। डायमंड, रोज़ पहनने वाली और मॉडर्न डिज़ाइन के लिए।" },
  royal_rajasthan: { name: "रॉयल राजस्थान", body: "महल, नक्काशीदार मेहराब और सुनहरी रोशनी। कुंदन, पोल्की और टेंपल ज्वेलरी के लिए।" },
  bridal_heritage: { name: "ब्राइडल हेरिटेज", body: "दुल्हन का रूप, लाल-सुनहरे रंग और गेंदे के फूल। शादी और त्योहार की ज्वेलरी के लिए।" },
  cinematic_luxury: { name: "सिनेमैटिक हाई ज्वेलरी", body: "गहरा बैकग्राउंड और खास रोशनी। बड़े हार और कीमती पत्थरों के लिए।" },
  quiet_luxury: { name: "क्वाइट लग्ज़री", body: "प्राकृतिक रोशनी और सहज अंदाज़। हल्की और रोज़ाना की ज्वेलरी के लिए।" },
  signature_studio: { name: "सिग्नेचर प्रोडक्ट स्टूडियो", body: "बिना मॉडल, सिर्फ़ ज्वेलरी का क्लोज़-अप। बारीक कारीगरी और पत्थरों की सेटिंग दिखाने के लिए।" },
};

const benefits = (lowest: string) => [
  { icon: IndianRupee, title: "बहुत कम खर्च", body: `फ़ोटोशूट, मॉडल और स्टूडियो का खर्च नहीं। बड़े प्लान पर एक फ़ोटो लगभग ${lowest} में।` },
  { icon: Clock, title: "लगभग एक मिनट", body: "नया डिज़ाइन आया? उसी दिन उसकी फ़ोटो वेबसाइट, Instagram और WhatsApp पर डालिए।" },
  { icon: ScanEye, title: "डिज़ाइन वही रहता है", body: "AI को निर्देश है कि डिज़ाइन, पत्थर और धातु का रंग न बदले। डाउनलोड से पहले असली फ़ोटो से मिलाइए।" },
  { icon: RotateCcw, title: "फ़ोटो न बने तो क्रेडिट वापस", body: "अगर कोई फ़ोटो नहीं बन पाती, तो उसका क्रेडिट अपने आप आपके अकाउंट में लौट आता है।" },
];

const BADGE_HI: Record<string, string> = { "Most Popular": "सबसे लोकप्रिय", "Best Value": "सबसे किफ़ायती" };
const inrPerPhoto = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

const PLAN_HI: Record<PlanId, string> = {
  starter: "छोटी दुकान और Instagram सेलर्स के लिए",
  growth: "हर हफ़्ते नए डिज़ाइन डालने वाले ऑनलाइन स्टोर के लिए",
  studio: "बड़े कैटलॉग वाले ब्रांड के लिए",
};

function faqs(trial: { enabled: boolean; priceInr: number; credits: number }) {
  return [
  {
    q: "GehnaFrame क्या है?",
    a: "GehnaFrame ज्वेलरी बिज़नेस के लिए एक AI फ़ोटोग्राफ़ी टूल है। आप अपनी ज्वेलरी की फ़ोटो अपलोड करते हैं, और यह उसी ज्वेलरी की नई, प्रोफ़ेशनल फ़ोटो बनाता है, चाहे मॉडल पर पहनी हुई हो या सिर्फ़ प्रोडक्ट की।",
  },
  {
    q: "क्या मुझे प्रोफ़ेशनल कैमरा चाहिए?",
    a: "नहीं। मोबाइल से खींची साफ़ फ़ोटो काफ़ी है। अच्छी रोशनी में, पूरा पीस फ़्रेम में और फ़ोकस में हो। JPG, PNG और WebP फ़ोटो (8 MB तक) चलती हैं।",
  },
  {
    q: "कौन-सी ज्वेलरी की फ़ोटो बनती है?",
    a: "अंगूठी, हार, पेंडेंट, झुमके और ईयररिंग, चूड़ी और कड़ा, मांग टीका, नथ, पायल और कमरबंद, यानी पहनी जाने वाली लगभग हर ज्वेलरी।",
  },
  {
    q: "क्या कोई फ़्री ट्रायल है?",
    a: trial.enabled
      ? `मुफ़्त क्रेडिट नहीं मिलते। नए लोगों के लिए ${inr.format(trial.priceInr)} का ट्रायल पैक है, जिसमें ${trial.credits} फ़ोटो बनती हैं। यह एक बार का भुगतान है, कोई सब्सक्रिप्शन नहीं, और हर अकाउंट पर सिर्फ़ एक बार, पहली खरीद के रूप में मिलता है।`
      : "मुफ़्त क्रेडिट नहीं मिलते। आप कोई भी मंथली प्लान या टॉप-अप पैक लेकर शुरू कर सकते हैं।",
  },
  {
    q: "अगर फ़ोटो न बने तो?",
    a: "जिस फ़ोटो को बनाया नहीं जा सका, उसका क्रेडिट अपने आप वापस मिल जाता है। ध्यान दें: किए गए भुगतान वापस नहीं होते। कोई दिक्कत हो तो हमें लिखिए, हम मदद करेंगे।",
  },
  {
    q: "बचे हुए क्रेडिट का क्या होता है?",
    a: "मंथली प्लान के बचे हुए क्रेडिट अगले महीने में जुड़ जाते हैं। टॉप-अप और ट्रायल पैक के क्रेडिट कभी एक्सपायर नहीं होते।",
  },
  ];
}

export default function HindiHome() {
  const { plans, trial, topUp, resolution } = loadBillingConfig();
  const lowest = Math.floor(Math.min(...plans.map(pricePerPhoto)));
  const FAQS = faqs(trial);
  const pair = showcasePairs.jhumkaRoyal;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "hi-IN",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" lang="hi" className={`${devanagari.className} flex-1 bg-ivory leading-relaxed`}>
        {/* Hero */}
        <section className="pt-28 pb-20 sm:pt-36 sm:pb-24">
          <Container className="grid items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="flex items-center gap-3 text-sm font-medium text-champagne-deep">
                <span aria-hidden className="h-px w-8 bg-champagne" />
                AI ज्वेलरी फ़ोटोग्राफ़ी
                <NextLink href="/" lang="en" className="ml-auto text-xs text-ink-muted underline underline-offset-4 lg:ml-4">
                  English
                </NextLink>
              </p>
              <h1 className="mt-6 text-[2.4rem] leading-[1.25] font-semibold sm:text-5xl sm:leading-[1.2]">
                ज्वेलरी की एक फ़ोटो दीजिए, <span className="text-champagne-deep">स्टूडियो जैसी फ़ोटो</span> पाइए।
              </h1>
              <p className="mt-6 text-lg text-ink-muted">
                मोबाइल से खींची साधारण फ़ोटो को GehnaFrame लगभग एक मिनट में मॉडल या प्रोडक्ट वाली सुंदर फ़ोटो में बदल देता
                है। न फ़ोटोग्राफ़र, न स्टूडियो, न मॉडल की बुकिंग।
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <CtaLink href={site.links.create} size="md" {...trackAttrs("cta_clicked", { cta: "create", location: "hi-hero" })}>
                  अपनी पहली फ़ोटो बनाइए
                </CtaLink>
                <a href="#keemat" className="text-sm font-medium underline decoration-champagne underline-offset-4">
                  कीमत देखें
                </a>
              </div>
              {trial.enabled ? (
                <p className="mt-6 text-sm text-ink-muted">
                  शुरुआत करें सिर्फ़ <span className="font-semibold text-obsidian">{inr.format(trial.priceInr)}</span> में:{" "}
                  {trial.credits} फ़ोटो का ट्रायल पैक।
                </p>
              ) : null}
            </div>
            <div className="relative lg:col-span-6">
              <div className="grid grid-cols-[0.8fr_1.2fr] items-end gap-3 sm:gap-4">
                <figure>
                  <div className="relative aspect-[4/5] overflow-hidden border-4 border-white shadow-md">
                    <Image src={pair.before.src} alt="पहले: दुकान में हाथ पर रखे झुमकों की मोबाइल फ़ोटो" fill priority placeholder="blur" sizes="(min-width: 1024px) 20vw, 40vw" className="object-cover" />
                  </div>
                  <figcaption className="mt-2 text-sm text-ink-muted">पहले: मोबाइल फ़ोटो</figcaption>
                </figure>
                <figure>
                  <div className="relative aspect-[4/5] overflow-hidden shadow-xl">
                    <Image src={pair.after.src} alt="बाद में: वही झुमके मॉडल पर, रॉयल राजस्थान स्टाइल में" fill priority placeholder="blur" sizes="(min-width: 1024px) 30vw, 60vw" className="object-cover" />
                  </div>
                  <figcaption className="mt-2 text-sm font-medium text-champagne-deep">बाद में: GehnaFrame से बनी फ़ोटो</figcaption>
                </figure>
              </div>
            </div>
          </Container>
        </section>

        {/* Steps */}
        <section id="kaise" aria-labelledby="kaise-heading" className="border-t border-obsidian/10 bg-white py-20 sm:py-24">
          <Container>
            <h2 id="kaise-heading" className="text-3xl font-semibold sm:text-4xl">
              कैसे काम करता है? सिर्फ़ 3 आसान स्टेप
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="border-t-2 border-champagne pt-6">
                  <p aria-hidden className="font-display text-5xl leading-none text-champagne italic">
                    {i + 1}
                  </p>
                  <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 text-ink-muted">{step.body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-10">
              <NextLink href="/how-it-works" lang="en" className="text-sm font-medium underline decoration-champagne underline-offset-4">
                पूरी गाइड देखें (English)
              </NextLink>
            </p>
          </Container>
        </section>

        {/* Before / after */}
        <section aria-labelledby="pehle-heading" className="bg-cream py-20 sm:py-24">
          <Container className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <h2 id="pehle-heading" className="text-3xl font-semibold sm:text-4xl">
                पहले और बाद में, खुद देखिए
              </h2>
              <p className="mt-4 text-lg text-ink-muted">
                ये सभी फ़ोटो दुकान के काउंटर या हाथ पर मोबाइल से खींची गई थीं। बीच की लाइन को खिसकाकर देखिए कि GehnaFrame
                ने इन्हें कैसे बदला।
              </p>
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <ComparisonSlider pairs={comparisonPairs} />
            </div>
          </Container>
        </section>

        {/* Styles */}
        <section aria-labelledby="style-heading" className="py-20 sm:py-24">
          <Container>
            <h2 id="style-heading" className="text-3xl font-semibold sm:text-4xl">
              छह फ़ोटो स्टाइल
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-ink-muted">हर स्टाइल ज्वेलरी को ध्यान में रखकर बनाया गया है: मॉडल, कपड़े, रोशनी और बैकग्राउंड, सब कुछ।</p>
            <ul className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {STYLE_IDS.map((id) => (
                <li key={id} className="border border-obsidian/10 bg-white">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image src={STYLE_PREVIEWS[id].image} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 30vw, 50vw" className="object-cover" />
                  </div>
                  <div className="p-4 sm:p-5">
                    <h3 className="font-semibold sm:text-lg">{STYLES_HI[id].name}</h3>
                    <p className="mt-1 text-sm text-ink-muted">{STYLES_HI[id].body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* Benefits */}
        <section aria-labelledby="fayde-heading" className="border-t border-obsidian/10 bg-white py-20 sm:py-24">
          <Container>
            <h2 id="fayde-heading" className="text-3xl font-semibold sm:text-4xl">
              ज्वेलर्स GehnaFrame क्यों चुनते हैं
            </h2>
            <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {benefits(inr.format(lowest)).map(({ icon: Icon, title, body }) => (
                <li key={title}>
                  <span className="flex size-12 items-center justify-center rounded-full bg-cream text-champagne-deep">
                    <Icon aria-hidden className="size-5" strokeWidth={1.5} />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-ink-muted">{body}</p>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* Pricing */}
        <section id="keemat" aria-labelledby="keemat-heading" className="scroll-mt-20 bg-ivory py-20 sm:py-24">
          <Container>
            <h2 id="keemat-heading" className="text-3xl font-semibold sm:text-4xl">
              आसान कीमत
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-ink-muted">
              1 क्रेडिट = 1 फ़ोटो। बड़े प्लान पर एक फ़ोटो सिर्फ़ लगभग {inr.format(lowest)} की।
            </p>

            {trial.enabled ? (
              <div className="mt-10 flex flex-col items-start gap-4 border-2 border-champagne bg-cream/70 p-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-3 text-lg">
                  <Sparkles aria-hidden className="mt-1.5 size-5 shrink-0 text-champagne-deep" strokeWidth={1.5} />
                  <span>
                    <span className="font-semibold">नए हैं? ट्रायल पैक: {trial.credits} फ़ोटो सिर्फ़ {inr.format(trial.priceInr)} में।</span>{" "}
                    <span className="text-ink-muted">एक बार का भुगतान, कोई सब्सक्रिप्शन नहीं। हर अकाउंट पर एक बार।</span>
                  </span>
                </p>
                <NextLink href="/billing" {...trackAttrs("cta_clicked", { cta: "buy-trial", location: "hi-pricing" })} className="cta-dark shrink-0 bg-obsidian px-6 py-3 font-medium text-ivory">
                  ट्रायल पैक लें
                </NextLink>
              </div>
            ) : null}

            <ul className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {plans.map((plan) => (
                <li
                  key={plan.id}
                  className={`flex flex-col border bg-white p-6 ${plan.recommended ? "border-2 border-obsidian" : "border-obsidian/12"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-semibold">{plan.name}</h3>
                    {plan.badge ? (
                      <span className={plan.recommended ? "bg-obsidian px-2 py-0.5 text-xs text-champagne" : "border border-champagne-deep/50 px-2 py-0.5 text-xs text-champagne-deep"}>
                        {BADGE_HI[plan.badge] ?? plan.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 min-h-12 text-sm text-ink-muted">{PLAN_HI[plan.id]}</p>
                  <p className="mt-4">
                    <span className="font-display text-4xl">{inr.format(plan.priceInr)}</span>
                    <span className="text-sm text-ink-muted"> / महीना</span>
                  </p>
                  <p className="mt-1 font-medium">
                    हर महीने {plan.creditsPerMonth} फ़ोटो{" "}
                    <span className="text-sm font-normal text-ink-muted">(≈ {inrPerPhoto.format(pricePerPhoto(plan))} प्रति फ़ोटो)</span>
                  </p>
                  <ul className="mt-4 flex-1 space-y-2 text-sm">
                    {[`${resolution} क्वालिटी की फ़ोटो`, "सभी छह स्टाइल", "फ़ुल-रिज़ॉल्यूशन डाउनलोड, कोई वॉटरमार्क नहीं", "बचे क्रेडिट अगले महीने जुड़ते हैं"].map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne-deep" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <CtaLink href={`/billing?plan=${plan.id}`} size="md" tone={plan.recommended ? "dark" : "outline-dark"} fullWidth className="mt-6">
                    यह प्लान चुनें
                  </CtaLink>
                </li>
              ))}
              <li className="flex flex-col border border-champagne-deep/40 bg-cream p-6">
                <h3 className="text-xl font-semibold">Enterprise</h3>
                <p className="mt-1 min-h-12 text-sm text-ink-muted">होलसेलर, मैन्युफ़ैक्चरर और सैकड़ों डिज़ाइन वाले ब्रांड के लिए</p>
                <p className="mt-4 font-display text-4xl">बात करें</p>
                <p className="mt-1 font-medium">आपकी ज़रूरत के हिसाब से कीमत</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm">
                  {["आपके लिए कस्टम कीमत और क्रेडिट", "Brand / Studio की सभी सुविधाएँ", "हमारी टीम आपको कॉल करेगी"].map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne-deep" />
                      {f}
                    </li>
                  ))}
                </ul>
                <CtaLink href="/custom-order" size="md" fullWidth className="mt-6">
                  कॉल के लिए अनुरोध करें
                </CtaLink>
              </li>
            </ul>
            <p className="mt-6 text-sm text-ink-muted">
              ज़्यादा फ़ोटो चाहिए? टॉप-अप: {topUp.credits} फ़ोटो {inr.format(topUp.priceInr)} में, कभी एक्सपायर नहीं। प्लान हर महीने
              अपने आप रिन्यू होते हैं, जब तक आप कैंसल न करें। ट्रायल और टॉप-अप एक बार का भुगतान हैं। दिखाई गई कीमत ही पूरी कीमत है, चेकआउट पर कोई अतिरिक्त शुल्क नहीं। सभी भुगतान अंतिम हैं।{" "}
              <NextLink href="/refund-policy" lang="en" className="text-obsidian underline decoration-champagne underline-offset-4">
                रिफ़ंड पॉलिसी
              </NextLink>
            </p>
          </Container>
        </section>

        {/* FAQ */}
        <section aria-labelledby="sawal-heading" className="border-t border-obsidian/10 bg-white py-20 sm:py-24">
          <Container className="max-w-3xl">
            <h2 id="sawal-heading" className="text-3xl font-semibold sm:text-4xl">
              अक्सर पूछे जाने वाले सवाल
            </h2>
            <div className="mt-8 divide-y divide-obsidian/10 border-y border-obsidian/10">
              {FAQS.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                    {f.q}
                    <span aria-hidden className="text-2xl text-champagne-deep transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-ink-muted">{f.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-6 text-sm text-ink-muted">
              और कोई सवाल? हमें लिखिए:{" "}
              <a href={`mailto:${site.email}`} className="text-obsidian underline decoration-champagne underline-offset-4">
                {site.email}
              </a>
            </p>
          </Container>
        </section>

        {/* Final CTA */}
        <section className="on-dark bg-obsidian py-20 text-ivory">
          <Container className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <h2 className="max-w-xl text-3xl leading-snug font-semibold">आपकी अगली ज्वेलरी फ़ोटोशूट बस एक फ़ोटो दूर है।</h2>
            <CtaLink href={site.links.create} tone="light" size="md">
              अभी शुरू करें
            </CtaLink>
          </Container>
        </section>
      </main>
      <Footer anchorBase="/" lang="hi" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
