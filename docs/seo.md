# SEO for GehnaFrame

How search visibility is built into the site, how to check it, and what to do next.
Competitor, search-intent, backlink and AI-crawler research is in [seo-research.md](seo-research.md).

No rankings or traffic are guaranteed. Everything here is ordinary, sustainable SEO:
crawlable pages, accurate metadata, useful content and genuine mentions.

---

## 1. What is in the code

| Area | Where | Notes |
|---|---|---|
| Titles, descriptions, Open Graph | each page's `metadata` / `*Metadata()` helper | Unique per page and per language |
| Canonical + hreflang | `languageAlternates()` in `src/i18n/config.ts` | English and Hindi point at each other; `x-default` is English. Blog posts are English only |
| Hindi language signal | `next.config.ts` headers | `Content-Language: hi-IN` on `/hi` and `/hi/*` (the shared root `<html>` says `en`) |
| Sitemap | `src/app/sitemap.ts` | Public pages only, both languages, real `lastmod` dates, public marketing images |
| robots.txt | `src/app/robots.ts` | Disallows app, admin, API and account pages. Robots is not security: those pages also require sign-in and are `noindex` |
| Structured data | `src/components/seo/StructuredData.tsx`, landing pages, `/pricing`, `/blog` | Organization, WebSite, SoftwareApplication with real prices from the billing config, FAQPage, BreadcrumbList, HowTo, Blog, BlogPosting. No ratings, reviews or invented numbers |
| Blog | `src/content/blog/` (typed posts) and `src/app/blog/` | No CMS. Add a post = add a module to `posts/` and to `index.ts` |
| llms.txt | `src/app/llms.txt/route.ts` | Optional summary for AI assistants, built from live config. Not a ranking factor |
| IndexNow | `scripts/indexnow.mjs`, CI deploy job, `public/<key>.txt` | See section 4 |
| Images | `scripts/generate-image-variants.mjs`, `src/lib/images/loader.ts` | Responsive WebP sizes, cached for a year, descriptive alt text from `src/content/media.ts` |

**Rules that keep it safe**
- Customer uploads, generated photos, shop logos and signed S3 URLs are never in the sitemap, IndexNow or any public page. They live behind sign-in and `noindex`.
- Prices in structured data and `llms.txt` come from `loadBillingConfig()`, so they never go stale.
- Hindi pages are not canonicalised to English: each language is its own canonical URL.

**When you add a public page:** add it to `SITEMAP_PAGES` in `src/app/sitemap.ts`, and if it has a Hindi version, to `LOCALIZED_ROUTES` in `src/i18n/config.ts`. Change a page's `updated` date only when its content meaningfully changes (that date drives both the sitemap and IndexNow).

---

## 2. Keyword to page map

Search volumes are not listed on purpose: use Google Search Console (actual impressions) and Google Keyword Planner if needed. Intent and the pages that rank today are in `seo-research.md`.

| Search intent | Example searches | Page |
|---|---|---|
| Brand | GehnaFrame, Gehna Frame, GehnaFrame AI, GehnaFrame pricing | `/`, `/pricing` |
| Core commercial | AI jewellery photography, AI jewellery photoshoot, AI jewellery photo generator, AI jewellery product photography | `/` (H1 + title), `/ai-jewellery-photoshoot` |
| Pricing | AI jewellery photography pricing, affordable jewellery photography India | `/pricing` |
| Per jewellery type | AI necklace / earrings / ring / bangle / pendant photography, AI bridal jewellery photography | `/ai-jewellery-photoshoot/<type>` |
| How it works | how to create jewellery photos with AI, jewellery model photos without a model | `/how-it-works`, blog guide 1 |
| Phone photography (informational) | how to photograph jewellery with a mobile phone, gold jewellery photography tips | blog guide 2 |
| Social / catalogue | jewellery photos for Instagram, jewellery catalogue for WhatsApp | blog guide 3 |
| Hindi | AI से ज्वेलरी फोटो कैसे बनाएं, ज्वेलरी फोटोशूट, ज्वेलरी फोटो बनाने वाला AI | `/hi`, `/hi/how-it-works`, `/hi/ai-jewellery-photoshoot/*` |
| Bulk / B2B | jewellery catalogue photography, bulk jewellery photos | `/custom-order` |

City pages (Surat, Jaipur, Mumbai...) were deliberately **not** created: GehnaFrame is an online tool with no local studios, and near-duplicate city pages would be doorway pages. City names can appear naturally inside genuine content (e.g. a real case study).

Some early Search Console queries are a competitor's brand ("gehna photo"). Don't target them; build the GehnaFrame brand instead (always one word, same logo and description everywhere).

---

## 3. Google Search Console and Bing Webmaster Tools

### One-time setup
1. **Google Search Console**: the property is already verified. Under *Sitemaps*, submit `https://gehnaframe.in/sitemap.xml`.
   - The "temporary processing error" usually clears by itself within a few days. If it persists for more than a week, open `https://gehnaframe.in/sitemap.xml` in a private window: it must load as XML with no Cloudflare challenge page (see section 5), then resubmit.
2. **Bing Webmaster Tools** (free): sign in, choose *Import from Google Search Console* (fastest) or verify the domain, then submit the same sitemap. Bing also powers DuckDuckGo, Yahoo and much of ChatGPT search's web results.
3. **URL Inspection** in Search Console: inspect `/`, `/pricing`, `/blog` and one blog post, then *Request indexing* for new pages (a handful per day is fine).
4. **Safe Browsing**: in Search Console, *Security & Manual Actions > Security issues* must say "No issues detected" before any promotion. Also check https://transparencyreport.google.com/safe-browsing/search?url=gehnaframe.in

### Weekly (15 minutes)
- *Performance > Search results*, last 7 days vs previous: clicks, impressions, CTR, average position. Filter *Query* by "gehnaframe" (brand) vs not (non-brand).
- *Pages > Why pages aren't indexed*: any new "Crawled, currently not indexed" or "Duplicate" entries for public pages.
- PostHog: sign-ups and purchases from organic visitors (see section 6).

### Monthly
- Queries with many impressions but CTR under 2% on positions 1 to 10: improve that page's title and description.
- Queries at positions 8 to 20: strengthen the matching page (more useful content, internal links from related pages).
- *Core Web Vitals* report (real users): mobile LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
- *Enhancements*: breadcrumbs, FAQ and other structured data without errors.
- Re-run the Rich Results Test (https://search.google.com/test/rich-results) and Schema Validator (https://validator.schema.org) on `/`, `/pricing`, one type page and one blog post after any template change.

---

## 4. IndexNow (Bing, Yandex, Seznam, Naver, Yep)

Free protocol: we tell participating search engines which URLs changed, so they recrawl sooner. Google does not use IndexNow (it uses the sitemap).

**How it works here**
- The key is the file `public/<32 hex characters>.txt` (its content is the key). It is public by design: it only proves we own the site.
- In the CI deploy job (`.github/workflows/ci.yml`):
  1. *IndexNow, snapshot sitemap before deploy* saves the live sitemap.
  2. The deploy runs and waits until the new version is live.
  3. *IndexNow, submit changed pages* reads the new live sitemap and submits only URLs that are new, whose `lastmod` changed, or that were removed. Nothing changed means nothing is sent, so redeploys don't spam.
- Only our own sitemap URLs are ever sent (public, canonical, indexable), and the script also refuses app, admin, API and auth paths. Customer images are never in the sitemap.
- Both steps use `continue-on-error`: IndexNow can never fail or block a deployment. Problems show as warnings in the run.

**First submission (after the first deploy with IndexNow)**
New pages (e.g. `/pricing`, `/blog`) are sent automatically by that deploy. To send every page once:
```bash
DRY_RUN=1 node scripts/indexnow.mjs submit --all   # preview
node scripts/indexnow.mjs submit --all             # send
```

**Verify**
1. `https://gehnaframe.in/<key>.txt` shows the key (no Cloudflare challenge).
2. In the GitHub Actions run, the IndexNow step prints the URLs and `submitted N URL(s) (HTTP 200)` or `HTTP 202` (202 = accepted, key check pending).
3. Bing Webmaster Tools > *IndexNow* shows the received URLs within a day or so.

**Rotate the key**: delete the old `public/*.txt`, add a new one (`node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"`, file name = content + `.txt`), deploy.

---

## 5. Cloudflare (free plan): settings to check

Change these only in the Cloudflare dashboard, by hand:
- **Security > Bots**: if *Bot Fight Mode* is on, confirm Googlebot and Bingbot are not challenged (Cloudflare lets verified bots through, but check *Security > Events* filtered by user agent "Googlebot" for blocks or challenges).
- **AI crawlers** (*Block AI bots* / AI Crawl Control): this blocks AI *training* crawlers and can also block AI *search* crawlers. Decide deliberately: see the user-agent table in `seo-research.md`. AI training permissions are a business decision and are not changed by this code.
- **Caching**: `/sitemap.xml`, `/robots.txt`, `/llms.txt` and the key file must never return a challenge or an HTML error page. HTML pages stay uncached at the edge by default (fine); `/_v/*` and `/_next/static/*` are cached long-term by their headers.
- **Always Use HTTPS** and a single hostname (`gehnaframe.in`, with `www` redirecting to it) should stay on.

---

## 6. Measuring organic results (PostHog)

PostHog already records page views with referrer and UTM data.
- Organic visitors: `$pageview` where *Referring domain* is google.*, bing.com, duckduckgo.com, chatgpt.com, perplexity.ai, gemini.google.com.
- Funnel: organic landing page → `/sign-up` → trial or pack purchase (the billing events already tracked).
- Search keywords are not available in analytics (search engines hide them): use Search Console for queries.

---

## 7. 90-day content calendar

One genuinely useful guide every two weeks beats many thin ones. Each needs real examples (our own before/after photos), practical steps, and no invented numbers.

| Week | Guide | Main intent |
|---|---|---|
| 0 | How to create professional jewellery photos using AI (published) | AI jewellery photography |
| 0 | How to photograph gold jewellery with a mobile phone (published) | phone jewellery photography |
| 0 | Jewellery photos for Instagram and a WhatsApp catalogue (published) | social / catalogue |
| 2 | Jewellery model photos without hiring models | AI jewellery model photography |
| 4 | Best backgrounds for gold, diamond and silver jewellery | product photography backgrounds |
| 6 | Bridal jewellery photography ideas for the wedding season | bridal jewellery photos |
| 8 | Preparing jewellery photos for an online store (sizes, white background, consistency) | ecommerce jewellery photos |
| 10 | AI jewellery photography vs a traditional photoshoot: an honest comparison | comparison |
| 12 | Hindi versions of the two best-performing guides | Hindi search |

After each post: add internal links to it from 1 or 2 related existing pages, and share it on Instagram, Pinterest and WhatsApp.

---

## 8. Off-page (needs your approval, nothing is submitted automatically)

See `seo-research.md` for the verified list (AI tool directories, SaaS review sites, Product Hunt, Indian startup platforms, jewellery industry media) with priorities. Never buy links, post fake reviews, or create business listings at addresses where you don't operate.
