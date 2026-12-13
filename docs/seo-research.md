# GehnaFrame SEO research

Research date: 13 December 2026. Prepared for GehnaFrame (https://gehnaframe.in). gehnaframe.in itself was not requested.

## How this was gathered, and its limits

- **Competitor pages** were rendered in headless Chrome (puppeteer-core) so that client-side content counts. Title, meta description, H1, H2/H3 outline, image `src`/`alt` and visible prices were read from the rendered DOM. Each site's `robots.txt` and `sitemap.xml` were fetched to count pages and articles.
- **Search results** came from a web search tool that uses a **US index**. None of the results are Google India (google.co.in) SERPs, and Hindi queries in particular are likely under-represented. Read every "what ranks" note in section 2 as directional only, and re-check it in an Indian SERP (for example Search Console or a VPN/incognito search from India) before acting on it.
- Several directory and review sites (G2, Capterra, YourStory, SaaSworthy, There's An AI For That, Toolify, AItoolnet, Retail Jeweller) returned HTTP 403 bot challenges to automated fetches. For those, details come from search snippets or third-party roundups and are marked **(unverified: secondary source)**. Bot challenges were not bypassed.
- Nothing was signed up for, submitted or posted.
- Inside quoted titles, the original em dash is shown as a hyphen.

---

## 1. Competitor analysis

### 1.1 Summary table

| Tool | Positioning | Pricing model | Visible prices (INR unless noted) | Indexable content (from sitemap) |
|---|---|---|---|---|
| Gehna Photo | AI catalogue photos for Indian jewellers | One-time credit packs | ₹1,499 / 20 images, ₹3,999 / 75, ₹19,999 / 500 (struck-through "was" prices shown) | 3 URLs (home, privacy, terms). No blog. |
| GehnaLab | AI jewellery photo studio, Jaipur team, Hindi/WhatsApp support | Pay per image, credits never expire | 1 free, ₹99 / 2, ₹199 / 3, ₹1,199 / 20, ₹3,499 / 75, ₹17,999 / 500 | 45 URLs: 11 guide pages + 23 blog posts |
| TryGehna | Virtual try-on + AI photoshoots for jewellery stores | Monthly subscription | ₹499 7-day trial, ₹999/mo Creator, ₹3,999/mo Pro per store | 36 URLs incl. ~19 English blog posts, Hindi and Arabic versions |
| Koro (getkoro.app) | General AI ad/UGC maker for Indian brands, jewellery is one vertical | Subscription | "from ₹999/month" (stated in Koro's own blog) | 1,720 blog URLs, 45 with "jewel" in the slug. No jewellery landing page in the pages sitemap. |
| Mishruh AI | AI jewellery photos, models and video | Prepaid periodic packs | Free 100 credits; ₹849 / 1 month; ₹2,249 / 3 months; ₹3,899 / 6 months (+18% GST) | 55 URLs: 38 `/use_case/` keyword pages, 1 blog post |
| AIVX | AI product photography for fashion and jewellery | Credit plans | ₹999 Trial, ₹4,999 Base, ₹9,999 Pro; 4K image = 52 credits | 61 URLs: per-jewellery-type pages + ~27 blog URLs |
| JewelViz | AI jewellery photography for Indian jewellers, Hinglish copy | Credit packs, "no subscription" | ₹0 trial (20 credits), ₹499, ₹999, ₹2,499, ₹4,999 | 26 URLs: 4 style pages, 12 blog posts, 2 city pages |
| Pixelcut | Global AI photo editor, jewellery landing page | Freemium subscription | Free; Pro $10/mo ($8 billed yearly); higher tier $30/mo ($24 yearly) | 206 URLs in main sitemap, 68 `/learn/` articles, 3 on jewellery. Has a Hindi (hi-in) locale. |
| Photoroom | Global AI product photo platform | Subscription | Pro ₹299/mo (₹167 billed yearly), Max ₹779/mo (₹334 yearly), higher tier ₹8,590/mo | 246 English blog posts, 2 on jewellery |
| Blend (blendnow.com) | Global AI product visuals, jewellery industry page | Subscription | Pro ₹1,499/mo, Max ₹2,999/mo (from WebFetch of pricing page) | 451 URLs, 7 jewellery blog posts + 1 industry page |

### 1.2 Per-competitor detail

#### Gehna Photo (https://gehnaphoto.com/)
- **Title:** "Gehna Photo - Professional Jewellery Photography"
- **Meta description:** about an "AI-powered jewellery photoshoot platform". It repeats "AI photoshoot" twice.
- **H1:** "Turn One Jewellery Photo Into a Premium Catalog."
- **Structure:** hero ("Join 9,300+ Indian jewellers", "first photos are free") > How It Works (3 steps) > before/after slider gallery > Simple Pricing (Solo, Signature, Studio + Custom Order) > FAQ > footer. No sub-pages beyond terms and privacy.
- **Styles:** you choose jewellery type, backdrop, tone and size. Preview asset paths show `closeup` and `modern_wear` per type (jewellery_set, bracelet, earring, ring, bracelet_bangle, payal). Claims "4K Quality Exports".
- **Pricing:** Solo ₹1,499 / 20 credits (₹74.95/image), Signature ₹3,999 / 75 (₹53.32/image), Studio ₹19,999 / 500 (₹40/image). 2 free images after adding a phone number. "100% refund" claim.
- **Content:** no blog. The sitemap lists 3 URLs.
- **Image SEO:** style preview images have empty `alt`. The slider uses generic alt text ("Input jewellery photo", "Generated output photo"). Filenames are generic (`input-1.jpg`, `output-1.jpg`, `preview.jpg`).
- **Listings found:** none in searches run for this report.

#### GehnaLab (https://gehnalab.com/)
- **Title:** "GehnaLab: AI Jewellery Photo Studio for Indian Jewellers"
- **Meta description:** one phone photo in, marketplace/catalogue/on-model images out, "1 image free".
- **H1:** "Studio photos of your jewellery, from one phone photo."
- **Structure:** hero with before/after drag slider plus a Hinglish line ("Phone se photo lijiye...") > per-piece style switcher > 3 steps > "Checked against your photo. If it fails our check, you don't pay." > trust blocks (privacy, "A small team in Jaipur") > pricing teaser > FAQ (includes a Hinglish question) > CTA. The footer links 5 "Guides" (keyword landing pages).
- **Styles ("Looks"):** Macro, Studio (white), Silk & Jasmine, Sand Silk, Heritage Ivory (on-model), Bridal (on-model), Daily Wear (on-model). Source: the table on https://gehnalab.com/ai-jewellery-photoshoot.
- **Pricing:** https://gehnalab.com/pricing. Packs from ₹99 / 2 up to ₹17,999 / 500 (₹36 to ₹66 per image). UPI/card/net banking. Failed images refunded. Credits never expire. A "Private studio" option for bulk.
- **Content strategy:** 23 blog posts plus 11 keyword landing pages, including `/ai-jewellery-photoshoot`, `/jewellery-photo-white-background`, `/jewellery-model-photoshoot`, `/kundan-polki-jewellery-photography`, `/temple-jewellery-photography`, `/jewellery-photos-for-instagram`, `/jewellery-catalogue-photos`, `/ai-earring-photography`, `/ai-ring-photography`, `/ai-bangle-photography` and `/online-jewellery-photo-studio`. Blog topics are heavily seasonal for India (Diwali, Dhanteras, Bhai Dooj, wedding season), plus marketplace guidelines (Amazon/Flipkart, Meesho/Myntra), cost of jewellery photography in India, phone photography, and jhumkas/chandbalis. Guide pages use a "Short answer / Key facts" block that is friendly to answer engines.
- **Image SEO:** the strongest of the set. Alt text is long and descriptive (e.g. a phone photo of gold peacock jhumkas "with pink stones and pearl drops on black cloth"). Filenames are descriptive (`jhumka-gold-black-cloth-v2.webp`, `bridal-north.webp`), served as WebP from a media subdomain at multiple widths. Thumbnails have empty alt.
- **robots.txt:** explicitly allows search/answer bots (Googlebot, Bingbot, Applebot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, DuckAssistBot) and also training bots (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Bytespider). It disallows app routes and `/md/`.
- **Listings found:** none in searches run for this report.

#### TryGehna (https://trygehna.com/)
- **Title:** "TryGehna - Virtual Jewellery Try-On & AI Photoshoots for Jewellery Stores"
- **Meta description:** virtual try-on and AI photoshoots for stores, "true to size... in store and online".
- **H1:** "TryGehna · Virtual jewellery try-on & AI photoshoots: More of your collection, shown and sold."
- **Structure:** a SaaS-for-showrooms page. It covers four tools (try-on, live redesign, photoshoot, catalogue), reusable AI models, English/Hindi/Arabic, lead management over WhatsApp, pricing in an H2, FAQ and "Request a private demonstration". It is sales-led ("Book a demo").
- **Styles:** photo studio scenes named "Marble Haveli", "Mehfil", "Studio Velvet" and "Courtyard". On-model and product-only modes. "Reusable AI models".
- **Pricing:** ₹499 7-day trial (20 credits), Creator ₹999/month (50 credits), Pro ₹3,999/month per store (200 credits, "was ₹7,999").
- **Content:** ~19 English blog posts (4 also in Arabic) plus `/hi` and `/ar` locale pages. Topics are mostly virtual try-on (accuracy, kiosk setup, privacy/consent, mangalsutra/bridal), with a few on AI photoshoots ("AI jewellery photoshoot vs studio shoot", gold/diamond product photography).
- **Image SEO:** short one-word alts ("Necklace", "Ring", "Mangalsutra"). Filenames are descriptive (`necklace-layered.jpg`, `kada-gold.jpg`) and served via Next.js `_next/image`.
- **Listings found:** none in searches run for this report.

#### Koro (https://getkoro.app/, jewellery content)
- **Homepage title:** "AI Ad Maker for Indian Brands - Koro AI | UGC Videos, Photoshoots, Fashion & Jewellery Content"
- **Homepage H1:** "AI UGC Maker Built For Indian Audiences". Jewellery appears as one H3 vertical ("AI Content For Jewellery Brands": reels, on-model reels, photoshoots).
- **Landing pages:** the pages sitemap (18 URLs) has **no dedicated jewellery landing page**. Jewellery SEO is done entirely through the blog.
- **Styles (as stated in Koro's own blog, not verified in-product):** templates "White Hero, Macro Detail, Festive, and Dark Luxe", plus "300 culturally trained Indian AI actors", per https://getkoro.app/blog/best-ai-tools-for-gold-jewellery-photography-2026-india.
- **Pricing:** "plans starting at just ₹999/month" (Koro blog). No pricing page in the pages sitemap; `/payment` exists.
- **Content strategy:** programmatic scale. There are 1,720 blog URLs, 45 of them jewellery slugs following templates such as "AI Jewellery Photoshoot for {Daily Wear | Festive | Gifting | Wedding Season} (India 2026 Playbook)" and "How to make AI jewellery reel {in Hindi | in Tamil | for Meesho sellers | without watermark}". Posts also expose a `/post.md` Markdown variant, which appeared in search results. Koro's blog pages ranked for several of our Indian bridal/model queries (section 2). Its "best AI tools" post ranks Koro #1.
- **Image SEO:** blog pages carry few content images; on the homepage, alts are generic ("Product Input", "Customer 1").
- **robots.txt:** explicitly allows search and training bots (GPTBot, ClaudeBot, PerplexityBot, Meta-ExternalAgent, Amazonbot, etc.).
- **Listings found:** no Product Hunt, YourStory or third-party review found for Koro (getkoro.app). Name collisions (Kor AI, Kokoro) dominate those searches.

#### Mishruh AI (https://mishruh.com/)
- **Title:** "AI Jewellery Photoshoots & Videos | Mishruh AI"
- **Meta description:** jewellery photoshoots, model shoots and videos, "150+ AI models", "Start free".
- **H1:** "Jewellery Videos Without the Studio"
- **Structure:** hero stats (150+ AI models, 4K) > "Trusted by 2,000+ jewellery brands" with placeholder-looking brand names > feature grid > video section > "50+ parameters" > interactive demo > 4 steps > gallery > testimonials with Western names > FAQ.
- **Styles:** AI jewellery models (all skin tones), flat lay and still life (marble, water, floating props), virtual try-on, macro detail, instant editing (gold tone/lighting), on-model video, product 360° video, Reels sizes.
- **Pricing:** https://mishruh.com/pricing/. Starter free (100 one-time credits); 1 Month ₹849 (1,000 credits, "approx. 45 HD images"); 3 Months ₹2,249 (2,000 credits, ~135); 6 Months ₹3,899 (6,000 credits, ~272). All +18% GST.
- **Content strategy:** 38 thin-looking static keyword pages under `/use_case/*.html` (e.g. `gold-necklace-photography.html`, `jewellery-photoshoot-with-model.html`, `macro-lens-jewellery-photography.html`). Several overlap (e.g. `jewellery-model-shoot`, `model-for-jewellery-shoot`, `jewellery-photography-model`). Only 1 blog post (Surat jewellers' photography costs).
- **Image SEO:** uses **Unsplash stock photos** with the alt "Luxury jewellery photographed with Mishruh AI" (an accuracy risk). Other alts are generic ("AI-generated jewellery result"). Some filenames are random (`generated_1780392475_CX9aEOyWAU.jpg`).
- **Listings found:** Product Hunt (https://www.producthunt.com/products/mishruh-ai, tagline "AI jewellery photos & videos from one product image", 6 points and 14 followers when fetched). YourStory company page (https://yourstory.com/companies/mishruh-ai, present in the search index; direct fetch returned 403).

#### AIVX (https://aivx.in/)
- **Title:** "AI Product Photography for Fashion and Jewellery | AIVX"
- **H1:** "AI Product Photography for Fashion and Jewellery". Jewellery hub: https://aivx.in/product-shoot/jewellery (H1 "AI Jewellery Photography Studio").
- **Structure:** dual-vertical (fashion + jewellery) > 3 steps > audience blocks (Shopify/Etsy, D2C, marketplace, Instagram boutiques, WhatsApp sellers) > category grid. Company pages include `/mission`, `/vision`, `/team` and `/location`.
- **Landing pages:** one per jewellery type: `/ai-ring-product-photography`, `/ai-earring-...`, `/ai-pendant-set-...`, `/ai-necklace-...`, `/ai-necklace-set-...`, `/ai-bangle-...`, plus fashion and accessories pages.
- **Styles:** colour "themes" per type (filenames show cream, rose-amber, navy-blue, white, light-green, brown) and "Clean white background product images". G2/Capterra listings describe CAD-to-image conversion and AI models **(unverified: secondary source)**.
- **Pricing:** https://aivx.in/pricing. Trial ₹999; Base ₹4,999 (5,000 credits + 10% first-time bonus); Pro ₹9,999 (10,000 + 20%); Enterprise custom. A 4K image costs 52 credits; 2K is "N/A for Jewellery".
- **Content:** ~27 blog URLs in the sitemap (e.g. "best AI platforms jewellery photoshoot editing").
- **Image SEO:** reasonable but repetitive alts ("AI product photography of jewellery model showcase"). Theme filenames are descriptive. Some alts are just "Brand".
- **Listings found:** G2 seller page (https://www.g2.com/sellers/aivx) and Capterra in several country editions (e.g. https://www.capterra.in/software/1112144/AIVX). Both appear in search; direct fetch returned 403 **(unverified: secondary source)**. The homepage shows a "Google Partner" image.

#### JewelViz (https://jewelviz.com/, mirror at https://jewelviz.netlify.app/)
- **Title:** "AI Jewellery Photography for Indian Jewellers | JewelViz"
- **Meta description:** "three AI-generated jewellery views from one product photo... Compare each result with the original before publishing."
- **H1:** "AI jewellery photography, starting with one photo."
- **Structure:** Hinglish H2s throughout ("EK PHOTOSHOOT KITNA MUSHKIL - AUR KITNA MEHENGA HAI?", "Transparent Pricing - Jo Dikhta Hai Wahi Hai", "Aksar Pooche Jaane Wale Sawaal"), 3 steps, Indian styling/cultural settings, 5-tier pricing, Hinglish FAQ.
- **Styles:** Indian cultural presets. The Product Hunt post names "Traditional Indian Bride", "Temple Pooja" and "Sangeet". Homepage examples show Palace Setting, Studio Portrait, Royal Interior, Showroom Close-up, Velvet Display and marigold bridal. Style pages: `/ai-photos/bridal-jewelry/`, `/kundan/`, `/polki/`, `/temple-jewelry/`.
- **Pricing:** Free Trial ₹0 (20 credits, 2 showcases), Basic ₹499 (60 credits), Pro ₹999 (150), Business ₹2,499 (400), Enterprise ₹4,999 (1,000). Each "showcase" produces 3 views.
- **Content:** 12 blog posts (phone photography in India, Kundan for ecommerce, bridal settings, "AI jewelry photography India kya hai", cost of a photoshoot in India) plus local pages `/jewellery-photography-mumbai/` and `/jewellery-photography-jaipur/`.
- **Image SEO:** good descriptive alts ("Bangles · Palace Setting - AI-generated JewelViz example") and descriptive filenames (`saree-bangles.jpg`, `anklet-palace.jpg`). The Netlify mirror canonicalises to jewelviz.com.
- **Listings found:** Product Hunt (https://www.producthunt.com/products/jewelviz: 3 upvotes, 4 followers, no reviews when fetched) plus two maker forum posts on Product Hunt.

#### Pixelcut (https://www.pixelcut.ai/ai-product-photography/jewelry)
- **Title:** "AI Jewelry Photography for Rings and Necklaces"
- **H1:** "AI Jewelry Photography for Rings, Necklaces, and More"
- **Structure:** feature H2s (accuracy, reflections and gemstones, on-skin, packshots, scale/API) > 4-step how-to > 8-question FAQ ("Can AI make jewelry photos?") > internal links.
- **Styles:** Studio packshot, lifestyle scenes (marble, velvet, stone), "Jewelry Scene" on-skin close-ups.
- **Pricing:** https://www.pixelcut.ai/pricing. Free; Pro $10/mo or $8/mo billed yearly (600 AI credits); next tier $30/mo or $24/mo yearly (3,600 credits).
- **Content:** a `/learn/` hub (68 articles), 3 of them on jewellery (tips, props, photographing for Etsy). A **Hindi locale** (`/hi-in/`) ranks for our Hindi queries (section 2).
- **Image SEO:** carousel images use the image URL as the alt text (a poor practice). Feature images have empty alt.
- **Listings:** widely present in roundups (not individually verified here).

#### Photoroom (https://www.photoroom.com/ai-product-photography/jewelry)
- **Title:** "Jewelry AI Product Photography for All Your Listings | Photoroom"
- **H1:** "Create professional jewelry product photos with AI"
- **Structure:** enterprise/scale framing (product library, brand standards, retailer delivery), customer stat, FAQ, app links.
- **Pricing:** INR shown to an Indian-IP visitor at https://www.photoroom.com/pricing: Pro ₹299/mo (₹167 billed yearly), Max ₹779/mo (₹334 yearly), top tier ₹8,590/mo.
- **Content:** 246 English blog posts, 2 on jewellery (`/blog/jewelry-product-photography`, `/blog/jewelry-photography-ecommerce`). Localised versions of the jewellery page (ru, th, ja) appear in search results.
- **Image SEO:** the hero and feature images observed had empty alt.
- **Search position:** appeared first or near the top for "AI jewelry photography", "AI jewellery photoshoot" and "AI jewellery photo generator" in the search tool used.

#### Blend (https://www.blendnow.com/industry/jewellery)
- **Title:** "AI for Jewellery Brands and Sellers | Blend | Blend AI"
- **H1:** "Create Jewellery Photography & Try-On Shots Instantly"
- **Structure:** asset types (photography, try-on, marketplace listings, size and scale, videos, bridal and campaign) > feature list > other industries.
- **Styles:** worn portrait, bridal campaign poster, macro, white background, size annotations, metal/stone variants.
- **Pricing:** Pro ₹1,499/month, Max ₹2,999/month (via WebFetch of https://www.blendnow.com/pricing; no clear free tier).
- **Content:** 7 jewellery blog posts (e.g. "how to create AI photoshoot for jewelry brand", "jewelry photography ideas", "AI jewelry product photography prompts"). These rank for "AI jewelry photography" and "jewellery photos for Instagram ideas".
- **Image SEO:** good descriptive alts on key images (e.g. "A single flatlay gold necklace transformed into a worn portrait shot, a bridal campaign poster, and a macro detail shot"). Some images have no alt. One filename is a raw "ChatGPTImage..." export.
- **Listings:** Product Hunt (https://www.producthunt.com/products/blend-8) appeared in a Product Hunt-restricted search.

### 1.3 Gaps and opportunities for GehnaFrame

1. **Per-type and per-style landing pages are now table stakes in India.** GehnaLab (earring, ring, bangle, kundan/polki, temple), AIVX (ring, earring, pendant set, necklace, necklace set, bangle) and JewelViz (bridal, kundan, polki, temple) all have them. GehnaFrame already has `/ai-jewellery-photoshoot/[type]`. Make sure each type page has unique copy, real before/after pairs of that type, an FAQ and Hindi equivalents under `/hi/`. Gaps nobody fills well: **mangalsutra, payal/anklet, nath, maang tikka, chains, men's kada, silver/oxidised, lab-grown diamond**.
2. **Hindi (Devanagari) content is almost empty.** JewelViz and GehnaLab use Hinglish in Latin script. TryGehna has `/hi` sales pages but no Hindi blog. For our Hindi queries, the pages found were Pixelcut's machine-localised `/hi-in/` page and generic global pages (section 2). Real Devanagari how-to articles ("AI से ज्वेलरी फोटो कैसे बनाएं", "मोबाइल से ज्वेलरी फोटो कैसे खींचें") look like the most open space.
3. **Trust and accuracy messaging wins over volume claims.** GehnaLab's "checked against your photo, you don't pay if it fails" and JewelViz's "compare each result with the original" address the main fear raised across results (AI altering prongs, stones, Kundan symmetry). Mishruh's stock Unsplash images and generic testimonials are a weakness to contrast against, by showing only real, unretouched before/after pairs with honest alt text.
4. **Image SEO is weak across most competitors.** Gehna Photo and Photoroom use empty alts, Pixelcut uses URL-as-alt, and Mishruh mislabels stock images. Descriptive filenames (`gold-jhumka-bridal-model-before-after.webp`), alt text naming the piece, material and style, an image sitemap, and `ImageObject` structured data would put GehnaFrame ahead of all but GehnaLab and JewelViz.
5. **One-time credit packs are a real differentiator against subscriptions** (TryGehna, Koro, Photoroom, Pixelcut, Blend, Mishruh's periodic packs). Only GehnaLab, Gehna Photo, JewelViz and AIVX also sell non-subscription packs. A plain-language "no subscription, credits don't expire" comparison page ("AI jewellery photo pricing in India") is a reasonable commercial-intent asset. Several competitors already publish "jewellery photoshoot cost in India" posts.
6. **Seasonal Indian calendar content** (Akshaya Tritiya, Dhanteras, Diwali, wedding season, Karva Chauth, Raksha Bandhan) is being used by GehnaLab and Koro. Publish 4 to 6 weeks before each event.
7. **Marketplace and WhatsApp workflow content:** Amazon/Flipkart/Meesho image rules, WhatsApp Business catalogue limits and Instagram sizes. GehnaLab covers some of this. GehnaFrame's existing post on Instagram/WhatsApp photos is a good base to expand into a cluster.
8. **Off-page presence is thin for every Indian competitor.** Only Mishruh (Product Hunt, YourStory), AIVX (G2, Capterra) and JewelViz (Product Hunt) showed any. Low-effort free listings (section 3) would put GehnaFrame level with or ahead of the Indian set.
9. **Avoid the anti-patterns observed:** Koro-style mass templated posts and Mishruh's 38 overlapping `/use_case/` pages (near-duplicate keyword variants). Prefer fewer, deeper pages with original images.

---

## 2. Search intent analysis

Method: one query per keyword group in a US-index web search tool. "Who ranks" lists the domains returned near the top. No volumes or difficulty scores are given.

| Keyword group | What ranks (observed) | Dominant intent | Competitiveness (qualitative) |
|---|---|---|---|
| AI jewelry photography / AI jewellery photoshoot / AI jewellery photo generator | Tool landing pages: Photoroom, Pixelcut, Mockey, Phot.ai, Nightjar, Rawshot, Blend industry page, Pebblely, getimg.ai, media.io. Blogs: Claid, Blend, Astria, Rewarx, Kive "8 best AI tools". Also Contra/Fiverr gigs and GIA. | Commercial / transactional (find a tool) | High. Funded global SaaS with dedicated jewellery pages plus listicles. No Indian tool appeared for the generic English head terms in this index. |
| Jewellery product photography online / for ecommerce (India) | IndiaMART studio listings (₹70 to ₹1,000 per image shown), Flipkart Seller Hub guide, Shopify blogs, Adobe India guide, Fiverr, local photographer sites. | Mixed: service-seeking (hire a studio) and informational | Medium. Dominated by marketplaces and big-brand guides. An "AI vs studio cost in India" page fits the service-seeking intent. |
| AI jewellery model photography | Tool pages (Dreamina/CapCut, Dresma, Pixelcut, Mockey, whatmore.ai, media.io, creati.ai), Fiverr gigs, dev.to and ecommercefastlane articles. | Commercial | High globally. Indian cultural framing (saree, bridal, Indian skin tones) is not present in the top global results. |
| Necklace (AI on model) | Mockey, Pebblely category and blog, Rawshot layered-necklace page, ai-flow template, piccopilot try-on, Astria, Nightjar. | Commercial | Medium to high. Programmatic per-type pages (Rawshot, Pebblely) rank. |
| Earrings | Rawshot per-type pages, Aragon earring generator, Piclumen, Rewarx blog, many "Top 10" listicles (gitnux, zipdo, worldmetrics, wifitalents). | Commercial, with listicle-heavy results | Medium. Listicle farms dominate, which suggests weak authority competition. |
| Ring | CapCut, Pixelcut, Photoroom blog, WeShop, Rewarx (several ring posts), LightX virtual ring try-on, listicles. | Commercial | Medium. |
| Bangles | Mostly listicles (worldmetrics, zipdo, gitnux) and Rawshot pages, plus media.io "bangle shop" portrait-trend pages. | Commercial, weakly served | Low to medium. Few genuine bangle-specific tool pages. An India-specific bangles/kada page is an opening. |
| Bridal jewellery photoshoot AI (India) | Koro blog posts (several), AIVX on G2, JewelViz Product Hunt post, Retail Jeweller India news (Indriya AI bridal campaign), easy-peasy.ai image page, jewelshoot. | Commercial plus inspiration | Low to medium. Indian players (Koro's blog) already rank, but there are few strong pages. |
| How to photograph jewellery with mobile phone | Informational guides: diyphotography.net, GIA, Fire Mountain Gems, Halstead, Sandmarc, Picup Media, Oberlo, Photoroom blog. | Informational (how-to) | Medium. Authoritative but generic and Western. An India-specific version (counter photo, tubelight/daylight, WhatsApp output) is differentiated. YouTube was not visible in this index; check it in an Indian SERP. |
| Jewellery photos for Instagram (ideas) | Listicle/idea blogs: thepreviewapp, Shotkit, Picup Media, thefuturerocks, Blend, Rewarx, GIVA blog, JCK. | Informational / inspiration | Medium. Image-led content (galleries, Pinterest) suits it. |
| WhatsApp catalogue (jewellery) | WhatsApp's own blog, Trengo, SleekFlow, respond.io, cm.com (generic catalogue how-tos). Nothing jewellery-specific apart from a consultant anecdote. | Informational (setup how-to) | Low for the jewellery-specific angle. Clear content gap. |
| ज्वेलरी फोटो बनाने वाला AI | Pixelcut `hi-in` jewellery page (top), WeShop `/hi/` pages, Revid.ai `/hi/`, iOS "Jewelry AI" app, Mishruh on YourStory, plus English global pages (Photoroom, Fotor, Dreamina, Perfect Corp, Dresma). | Commercial (find a tool) | Low to medium. Mostly machine-localised pages from global tools. Native Hindi pages from an Indian tool would be competitive. |
| AI से ज्वेलरी फोटो कैसे बनाएं | Pixelcut `hi-in`, WeShop `/hi/`, Revid.ai `/hi/`, CapCut/Dreamina guides in other languages, Photoroom. | Informational how-to with tool intent | Low. Almost no native Hindi how-to content observed. |
| ज्वेलरी फोटोशूट | English Shopify blogs, Pixelcut `hi-in/learn` (tips, props), GIA. | Informational | Low. Results fall back to English, which signals thin Hindi supply. |

Additional observations:
- Indian AI competitors (GehnaLab, Gehna Photo, TryGehna, Mishruh, AIVX, JewelViz) were not returned for the generic English head terms in this US index. Koro's blog surfaced for India-qualified queries ("... India", bridal). Indian-SERP behaviour may differ.
- "Top 10 best X generator" listicle farms (gitnux, zipdo, worldmetrics, wifitalents, Rawshot's own `/best/` pages) occupy many per-type queries. Being listed in them is possible but low value. Outranking them with genuinely specific pages looks feasible.
- Fiverr/Contra gigs rank for several "AI jewellery photoshoot" variants, so part of the audience wants a done-for-you service. GehnaFrame's custom-order page can target that.

---

## 3. Off-page and backlink opportunities

Status key: **Verified** = the submission page or official doc was read for this report. **Secondary** = only third-party or search-snippet evidence (the site blocked automated fetch).

### 3.1 AI tool directories

| Priority | Site | URL | Free / paid | What is needed | Relevance | Status |
|---|---|---|---|---|---|---|
| High | Product Hunt | https://www.producthunt.com (launch guide: https://help.producthunt.com/en/articles/17734646-8-launch-faq-and-myths) | Free. Per the PH FAQ (via search snippet): "Submitting a launch, commenting, and reaching Product of the Day are all free". Paid ad campaigns are separate. | Personal (not company) maker account, product page (tagline, gallery, first comment), launch date from tomorrow up to 30 days ahead. Relaunch allowed after 2 months. Buying upvotes gets a launch removed. | High. Mishruh and JewelViz are already there with small traction (6 and 3 upvotes), so the bar is low. | Verified (help centre structure via WebFetch; FAQ wording via search snippet) |
| High | Future Tools | https://www.futuretools.io/submit-a-tool | Free. The form asks for no payment. Manual review, inclusion not guaranteed. | Tool name, URL, short description, category, pricing model, email | Medium to high (AI tool audience) | Verified (page loads; review note read) |
| Medium | There's An AI For That | https://theresanaiforthat.com/submit/ | Paid. Reported $49 one-time website listing; newsletter placement extra (reported $347 to $437). | Tool details, payment | Medium. High-traffic AI directory; generic audience. | Secondary (site returned 403) |
| Medium | Toolify | https://www.toolify.ai/submit | Paid. Reported $99 one-time, published within ~48 h, no free route. | Name, URL, checkout | Medium | Secondary (403) |
| Low | Futurepedia | https://www.futurepedia.io/submit-tool | No working route found. `/submit-tool` and `/enhanced` both returned **404** on 13 Dec 2026. Third parties quote $197 to $497 but could not confirm. Avoid resellers promising placement. | n/a | Low until a submit route reappears | Verified 404 |
| Low | AItoolnet | https://www.aitoolnet.com/ | Unknown. Site exists but returned a 403 challenge; no submission terms found. | n/a | Low | Not verified |

### 3.2 SaaS review sites

| Priority | Site | URL | Free / paid | What is needed | Relevance | Status |
|---|---|---|---|---|---|---|
| High | G2 | https://sell.g2.com/create-free-profile | Free profile. Paid tiers add customisation, analytics and leads. | Request form, then ~3 to 5 business days of research-team vetting, then claim the profile (1 to 3 business days). Log in with LinkedIn, Google or business email. | Medium. AIVX is already listed. Reviews from real jewellers matter more than the listing. | Verified |
| High | Capterra (+ GetApp, Software Advice) | https://digital-markets.gartner.com/capterra-vendor-signup (vendor info: https://www.capterra.com/vendors/) | Free listing; PPC bidding is optional and paid. One third-party review says free profiles carry no website link. Ownership of the vendor portal (Gartner vs G2) is reported inconsistently. | Vendor sign-up, approval email, then portal access | Medium. AIVX is listed on Capterra India and other locales. | Secondary (portal did not load for automated fetch) |
| Medium | SaaSworthy | https://www.saasworthy.com/ | Reported freemium (free listing + paid upgrades), reportedly dofollow | Register, product details, pricing, features | Low to medium | Secondary (403) |

### 3.3 Indian startup platforms

| Priority | Site | URL | Free / paid | What is needed | Relevance | Status |
|---|---|---|---|---|---|---|
| High | YourStory company pages | https://yourstory.com/companies | Reported free; the page describes the list as "Curated by YourStory", so approval is not automatic. | Company profile via "List Your Company" | Medium to high. Mishruh has a page, and it surfaced in a Hindi-query search. | Secondary (403) |
| Medium | Inc42 | https://inc42.com/startup-submission/ (editorial: editor@inc42.com, from the Inc42 contact page via search) | Free editorial pitch; paid "Startup Booster Packages" exist | Startup story pitch; editorial selection ("1 in 20+" per their Spotlight form) | Medium | Secondary (page loads; form content not readable by automated fetch) |
| Medium | Startup India (DPIIT recognition) | https://www.startupindia.gov.in/ (recognition: https://www.startupindia.gov.in/content/sih/en/startup-scheme.html) | Free ("does not charge any fee", per official page via search) | Must be a Private Ltd company, LLP or registered partnership. Apply via the National Single Window System (nsws.gov.in), "Registration as a Startup". Documents include MoA/LLP deed. | Medium. Mainly a credibility and benefits signal, not a strong SEO link. Only applicable if GehnaFrame is a registered entity of those types. | Secondary (official pages via search snippets) |

### 3.4 Google Business Profile: eligibility notes

From Google's guidelines (https://support.google.com/business/answer/3038177, read via WebFetch):
- Eligible only for businesses that have "a physical location that customers can visit, or travels to customers where they are". An online-only SaaS with no customer-facing location does not meet this.
- Virtual offices and rented mailing addresses are not eligible. PO boxes are not accepted. Coworking spaces qualify only with signage, staff present and customers received during business hours.
- **Recommendation:** only create a profile if GehnaFrame has a real, staffed address where customers are received (for example a studio that handles custom orders in person). Do not create one at a home or virtual address that customers cannot visit.

### 3.5 Jewellery industry publications and associations (India)

| Priority | Outlet | URL | How to engage | Free / paid | Relevance | Status |
|---|---|---|---|---|---|---|
| High | Retail Jeweller India | https://retailjewellerindia.com/ (advertising: https://retailjewellerindia.com/advertise-with-us/) | Editorial story pitch. Their digital newsletters list Soma Bhatta (editor and publisher) as the contact "to feature your story". Advertising is separate. | Editorial free, advertising paid | High. It already covers AI in jewellery (Indriya AI bridal campaign) and reaches retail jewellers directly. | Secondary (site 403 to automated fetch; contacts from their PDF newsletters via search) |
| High | Solitaire International (GJEPC's magazine) | https://gjepc.org/solitaire/ | Editorial pitch or data story. It published "AI Pushes Jewellery from Experimentation to Execution" and "AI Gains Ground in Jewellery Design". | Editorial free; advertising via GJEPC (rates not verified) | High (trade audience, .org domain) | Page verified to load (HTTP 200); submission process not verified |
| Medium | Indian Jeweller (IJ) | https://www.indianjeweller.in/ | Press release or story to the Mumbai office (mumbai@indianjeweller.in, from a 2022 issue; may be outdated) | Not verified | Medium. B2B bi-monthly from the JH Group. | Site loads (200); submission process not verified |
| Low | GJEPC membership | https://gjepc.org/ | GJEPC is an export promotion council; membership targets exporters. Not a fit for a SaaS tool. Better to engage via Solitaire or events. | n/a | Low | Membership eligibility not verified |

Other angles: trade shows such as IIJS (run by GJEPC) for demos and press, though participation terms were not checked. Pitch data-led stories, for example "what a counter phone photo becomes", or a cost comparison between studio and AI.

### 3.6 Pinterest, YouTube and Instagram content ideas

These platforms are content channels; GehnaFrame would publish its own material. Platform terms and costs were not re-verified for this report.

- **Pinterest** (image search behaves like a search engine for "jewellery photography ideas"):
  - Boards per jewellery type and per style (Studio white, Model, Festive, Bridal).
  - Before/after Pins with keyword titles ("Gold jhumka phone photo to bridal model photo").
  - Each Pin links to the matching type page.
  - "Instagram jewellery photo ideas" idea Pins, since that query is answered by idea-listicles (section 2).
- **YouTube** (ranking for Hindi how-to queries was not observable in the index used; verify in India):
  - Hindi Shorts: "AI से ज्वेलरी फोटो 60 सेकंड में", "मोबाइल से ज्वेलरी फोटो कैसे खींचें".
  - A 5 to 8 minute Hindi walkthrough (counter photo > six styles > WhatsApp catalogue upload).
  - Embed each video on the matching blog post with a `VideoObject` schema.
- **Instagram:**
  - Reels showing a slider reveal of a real customer piece (with permission).
  - Weekly "one piece, six styles" carousels.
  - Festival-timed posts (Dhanteras, Akshaya Tritiya, wedding season).
  - Hindi captions.
  - A highlight that answers "will AI change my design?" with real before/after pairs.

---

## 4. AI search crawlers: search vs training

| Company | User-agent / token | Role | What blocking it does | Official doc |
|---|---|---|---|---|
| OpenAI | **OAI-SearchBot** | Search. "used to surface websites in search results in ChatGPT's search features." | Opted-out sites "will not be shown in ChatGPT search answers" (they can still appear as navigational links). Changes take ~24 h. IPs: https://openai.com/searchbot.json | https://developers.openai.com/api/docs/bots (redirected from platform.openai.com/docs/bots) |
| OpenAI | **ChatGPT-User** | User-initiated fetch (a user asks ChatGPT or a Custom GPT to visit a page). "not used for crawling the web in an automatic fashion" and not used to decide Search inclusion. | "Because these actions are initiated by a user, robots.txt rules may not apply." Blocking at the server/WAF stops live fetches for users. IPs: https://openai.com/chatgpt-user.json | same |
| OpenAI | **GPTBot** | Training. "Disallowing GPTBot indicates a site's content should not be used in training generative AI foundation models." | Opt-out of training only. Independent of OAI-SearchBot. IPs: https://openai.com/gptbot.json | same |
| OpenAI | OAI-AdsBot | Checks ChatGPT ad landing pages only | Not relevant unless running ChatGPT ads | same |
| Perplexity | **PerplexityBot** | Search. Surfaces and links sites in Perplexity results; "not used to crawl content for AI foundation models." | Perplexity recommends allowing it "to ensure your site appears in search results", so blocking likely removes you from Perplexity results. | https://docs.perplexity.ai/guides/bots |
| Perplexity | **Perplexity-User** | User-requested fetch; "not used for web crawling or to collect content for training". | "this fetcher generally ignores robots.txt rules". Only a WAF/server block stops it. The doc notes Cloudflare Bot Fight Mode may still challenge Perplexity bots even with allow rules. | same |
| Google | **Googlebot** | Google Search crawler. Content it can reach may be used by Google Search, including generative AI features in Search (AI Overviews, AI Mode), and by non-Search generative AI products, subject to the controls below. | Blocking Googlebot removes you from Google Search entirely, including AI Overviews and AI Mode. **Never block it.** | https://developers.google.com/search/docs/fundamentals/gen-ai-controls ; crawler list: https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers |
| Google | **Google-Extended** (robots.txt token only; no separate HTTP user agent) | Controls use of Googlebot-crawled content for training future foundation models and for grounding in Google generative AI products "aside from Search" (e.g. Gemini app, Vertex AI). | Limits training and non-Search grounding. Google states it "doesn't impact a site's inclusion in Google Search" and is not "used as a ranking signal". It does **not** control AI Overviews or AI Mode. | https://developers.google.com/crawling/docs/google-extended |
| Google | **Search generative AI control** (Search Console setting, not a user agent) | Include or exclude a site's links and content from Search generative AI features (AI Overviews, AI Mode, Discover AI features). Rolled out to all sites by 31 Aug 2026; default is Include. | Exclude means no links, grounding, impressions or traffic from those features. It is not a ranking signal for the rest of Search and does not affect training. Takes effect in ~1 to 2 days. Page-level alternatives: `nosnippet`, `max-snippet`, `data-nosnippet`, `noindex`. | https://support.google.com/webmasters/answer/16908024 |
| Anthropic | **Claude-SearchBot** | Search indexing to improve Claude's search results | Blocking prevents indexing and "may reduce its visibility and accuracy in user search results". | https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler |
| Anthropic | **Claude-User** | Fetches pages when a Claude user asks a question | Blocking prevents retrieval for user queries, which may lower visibility in user-directed web search. | same |
| Anthropic | **ClaudeBot** | Training data collection | Blocking means the site's "future materials should be excluded from our AI model training datasets". | same |
| Microsoft | **Bingbot** (one crawler for Bing, Copilot and grounding API) | Bing's crawler list names Bingbot as the standard crawler. There is no separate Copilot crawler. The Webmaster Guidelines say they cover "Bing search experiences, Copilot, and grounding API results". | Blocking Bingbot removes you from Bing and Copilot. Current controls in the guidelines: `NOARCHIVE` "prevents content from being used in Copilot responses and grounding results"; `NOCACHE` "limits Copilot to using only the URL, title, and snippet"; `NOINDEX` removes a page from Bing, Copilot and grounding. **Announced change (secondary sources only, not confirmed on an official page):** new "AI Training" and page-level "AI Grounding" preferences replace NOARCHIVE/NOCACHE from 1 Feb 2027, with the old tags no longer read after 1 Mar 2027. Re-check before relying on it. | https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a ; https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0 |
| Apple | **Applebot** | Crawler powering Spotlight, Siri and Safari search; may also supply context for AI answers and may help train Apple's models. | Blocking it removes content from Apple search features. | https://support.apple.com/en-us/119829 |
| Apple | **Applebot-Extended** (control token; "does not crawl webpages") | Opt-out from use of Applebot-crawled data to train Apple's foundation models | Disallowed pages "can still be included in search results". It is not used for ranking. | same |

**Practical reading for GehnaFrame:** GehnaFrame's current `src/app/robots.ts` allows all user agents except private routes. That already permits every search and answer bot above. Whether to also allow training bots (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended) is a business choice. Blocking them does not affect Google, Bing, ChatGPT search, Perplexity or Claude search visibility. Both GehnaLab and Koro explicitly allow them.

### Cloudflare settings and their effect

- **AI Crawler and Agent access policies** (formerly "Configure AI bot policies", the successor to the older "Block AI bots/scrapers" toggle). Source: https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/
  - Policies are set per behaviour: **Search** (crawlers that index content to answer questions later), **Agent** (real-time fetches on a person's behalf, e.g. ChatGPT-User, Claude-User, Perplexity-User) and **Training**.
  - Actions are Block, Block on pages with ads, Allow, and (Training only) Disallow via robots.txt.
  - Each policy "applies to Verified bots with that behavior and matching unverified bots". Training actions "also apply to mixed-purpose crawlers used for both Search and Training".
  - The default for new domains is Allow for all three.
  - Implication: setting **Search** to Block would block OAI-SearchBot, PerplexityBot, Claude-SearchBot and similar, and remove GehnaFrame from those AI search products. Setting **Training** to Block would block GPTBot and ClaudeBot, and possibly mixed-purpose crawlers.
  - Googlebot and Bingbot are classified as search engine crawlers in Cloudflare's verified-bot list (https://developers.cloudflare.com/bots/concepts/bot/verified-bots/). The docs read for this report do not say whether Cloudflare's "Search" behaviour bucket includes them. A community thread reports GoogleOther being caught by "Block AI bots". After any change, check Security > Events and Google Search Console crawl stats.
- **robots.txt setting / Bot Preference Sync** (https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/): when enabled and any policy is Block or Disallow, Cloudflare prepends managed directives and its Content Signals Policy to your robots.txt. With Training on Disallow, it also blocks training crawlers at the edge (mixed-purpose crawlers excluded). With everything on Allow, robots.txt is served unchanged.
- **Bot Fight Mode** (Free plan; https://developers.cloudflare.com/bots/get-started/bot-fight-mode/):
  - It issues computationally expensive challenges to requests matching bot patterns.
  - It "cannot be customized, adjusted, or reconfigured via WAF custom rules", and Skip/Bypass/Allow rules have no effect because it runs outside the Ruleset Engine.
  - JavaScript Detections are forced on (CSP must allow `/cdn-cgi/challenge-platform/`).
  - Cloudflare's docs do **not** explicitly state that Bot Fight Mode exempts Googlebot. The verified-bots page says "Historically, Verified bots have been excluded in default bot configurations across all plans". Cloudflare community threads report both "BFM automatically allows Verified Bots" and cases of Googlebot getting challenged.
  - Perplexity's docs warn that Bot Fight Mode may challenge its bots, and you cannot add exceptions.
  - **Recommendation:** for an SEO-dependent site, leave Bot Fight Mode **off**, or use Super Bot Fight Mode (Pro+), which has a separate "Verified bots" action and supports Skip rules. Then monitor Search Console crawl errors.
- **Super Bot Fight Mode** (Pro, Business, Enterprise; https://developers.cloudflare.com/bots/get-started/super-bot-fight-mode/): configurable actions for "Definitely automated", "Likely automated" and "Verified bots". Exceptions are possible through WAF custom rules with the Skip action.

GehnaFrame is deployed via Coolify on Lightsail. Whether Cloudflare sits in front of gehnaframe.in was not checked for this report. The settings above only matter if it does.
