#!/usr/bin/env node
/**
 * IndexNow: tell Bing (and the other IndexNow engines: Yandex, Seznam, Naver,
 * Yep...) which public pages were added, changed or removed by a deployment.
 * Free; no account needed. https://www.indexnow.org/documentation
 *
 * Usage (CI runs steps 1 and 2 around the production deploy):
 *   node scripts/indexnow.mjs snapshot <file>   save the live sitemap (before deploy)
 *   node scripts/indexnow.mjs submit <file>     diff the live sitemap against <file> and submit changes
 *   node scripts/indexnow.mjs submit --all      submit every sitemap URL (one-off, e.g. first setup)
 *
 * Only URLs from our own sitemap.xml are ever submitted (public, canonical,
 * indexable pages), filtered again against private path prefixes. A URL is
 * submitted when it is new, its <lastmod> changed, or it disappeared (removed
 * pages return 404, which IndexNow understands). Nothing changed -> nothing sent.
 *
 * Environment:
 *   SITE_URL       default https://gehnaframe.in
 *   INDEXNOW_KEY   optional; default: the 32-hex <key>.txt file in public/
 *   DRY_RUN=1      print what would be sent, send nothing
 *
 * Never fails the caller for IndexNow problems: it prints a warning and exits 0.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const SITE = (process.env.SITE_URL || "https://gehnaframe.in").replace(/\/+$/, "");
const HOST = new URL(SITE).host;
const PROTOCOL = new URL(SITE).protocol; // https: in production
const ENDPOINT = "https://api.indexnow.org/indexnow";
const DRY_RUN = process.env.DRY_RUN === "1";
const MAX_URLS = 10_000; // IndexNow limit per request
/** Safety net on top of the sitemap: never submit these, even if listed by mistake. */
const PRIVATE = /^\/(api|admin|account|billing|create|dashboard|invoices|photos|onboarding|sign-in|sign-up|forgot-password|reset-password|verify-email)(\/|$)/;

const warn = (msg) => {
  console.log(`::warning::IndexNow: ${msg}`);
  process.exit(0);
};

function findKey() {
  if (process.env.INDEXNOW_KEY) return process.env.INDEXNOW_KEY.trim();
  const dir = path.join(process.cwd(), "public");
  const file = existsSync(dir) ? readdirSync(dir).find((f) => /^[a-f0-9]{32}\.txt$/.test(f)) : undefined;
  return file ? readFileSync(path.join(dir, file), "utf8").trim() : "";
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { "User-Agent": "GehnaFrame-IndexNow/1.0" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${url} returned HTTP ${res.status}`);
  return res.text();
}

/** sitemap.xml -> Map(url -> lastmod), only our own public URLs (same protocol and host as SITE_URL). */
function parseSitemap(xml) {
  const entries = new Map();
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    if (!loc) continue;
    let url;
    try {
      url = new URL(loc);
    } catch {
      continue;
    }
    if (url.protocol !== PROTOCOL || url.host !== HOST || url.search || PRIVATE.test(url.pathname)) continue;
    entries.set(url.href.replace(/\/$/, "") || url.href, block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() ?? "");
  }
  return entries;
}

async function liveSitemap() {
  return parseSitemap(await fetchText(`${SITE}/sitemap.xml?ts=${Date.now()}`));
}

async function snapshot(file) {
  try {
    const entries = await liveSitemap();
    writeFileSync(file, JSON.stringify(Object.fromEntries(entries)));
    console.log(`IndexNow: saved ${entries.size} URLs from the live sitemap.`);
  } catch (error) {
    // No snapshot -> the submit step submits nothing (it can't tell what changed).
    console.log(`::warning::IndexNow: could not snapshot the sitemap (${error.message}).`);
  }
}

async function submit(arg) {
  const key = findKey();
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) warn("no valid key found (public/<key>.txt or INDEXNOW_KEY); skipping.");
  const keyLocation = `${SITE}/${key}.txt`;

  let current;
  try {
    current = await liveSitemap();
  } catch (error) {
    warn(`could not read the live sitemap (${error.message}); skipping.`);
  }

  let urls;
  if (arg === "--all") {
    urls = [...current.keys()];
  } else {
    if (!arg || !existsSync(arg)) warn("no pre-deploy snapshot; nothing submitted (run with --all for a full submission).");
    const before = new Map(Object.entries(JSON.parse(readFileSync(arg, "utf8"))));
    const changed = [...current].filter(([url, lastmod]) => before.get(url) !== lastmod).map(([url]) => url);
    const removed = [...before.keys()].filter((url) => !current.has(url));
    urls = [...changed, ...removed];
    console.log(`IndexNow: ${changed.length} new or updated, ${removed.length} removed.`);
  }
  urls = [...new Set(urls)].slice(0, MAX_URLS);
  if (!urls.length) {
    console.log("IndexNow: no changes since the last deployment; nothing to submit.");
    return;
  }
  for (const url of urls) console.log(`  ${url}`);

  // The key file must be live, or every engine rejects the submission.
  try {
    if ((await fetchText(keyLocation)).trim() !== key) warn(`${keyLocation} does not contain the key; skipping.`);
  } catch (error) {
    warn(`key file not reachable (${error.message}); skipping.`);
  }

  if (DRY_RUN) {
    console.log(`IndexNow: DRY_RUN, would submit ${urls.length} URL(s).`);
    return;
  }
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key, keyLocation, urlList: urls }),
      signal: AbortSignal.timeout(30_000),
    });
    // 200 OK / 202 Accepted (key validation pending) are both success.
    if (res.status === 200 || res.status === 202) console.log(`IndexNow: submitted ${urls.length} URL(s) (HTTP ${res.status}).`);
    else warn(`submission returned HTTP ${res.status} (${(await res.text()).slice(0, 200)}).`);
  } catch (error) {
    warn(`submission failed (${error.message}).`);
  }
}

const [command, arg] = process.argv.slice(2);
if (command === "snapshot" && arg) await snapshot(arg);
else if (command === "submit") await submit(arg);
else {
  console.error("Usage: node scripts/indexnow.mjs snapshot <file> | submit <file> | submit --all");
  process.exit(2);
}
