// Crawl www.silverwebbuzz.com: sitemaps + REST seeds + followed internal links.
// Playwright (Chromium) renders each page; plain fetch + cheerio is the fallback.
// Respects robots.txt, 1 s between page requests, resumable (existing page JSON is reused).
//
//   node crawler/crawl.mjs            # crawl / resume
//   node crawler/crawl.mjs --fresh    # ignore existing page JSON
//   node crawler/crawl.mjs --max=50   # cap pages (testing)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as cheerio from 'cheerio';
import robotsParser from 'robots-parser';
import { chromium } from 'playwright';
import {
  OUT, SITE, UA, DELAY_MS, sleep, ensureDir, writeJson, readJson, politeFetch,
  normalizeUrl, isInternal, isFileUrl, pageFileName, log,
} from './lib.mjs';
import { extractPage, extractMenus, extractFooter, extractLogo, findTracking } from './extract.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const MAX = Number(args.max || 5000);
const PAGES = ensureDir(path.join(OUT, 'pages'));
const RAW = ensureDir(path.join(OUT, 'raw'));
const GLOBAL = ensureDir(path.join(OUT, 'global'));

// ---------- robots.txt ----------
const robotsRes = await politeFetch(`${SITE}/robots.txt`);
const robotsTxt = await robotsRes.text();
fs.writeFileSync(path.join(GLOBAL, 'robots.txt'), robotsTxt);
const robots = robotsParser(`${SITE}/robots.txt`, robotsTxt);
const allowed = (u) => robots.isAllowed(u, 'SWB-SiteAudit') !== false;

// ---------- sitemaps ----------
const sitemapInfo = new Map(); // url -> { sitemap, lastmod, images }
const sitemapLog = [];
async function readSitemap(url, depth = 0) {
  if (depth > 3 || sitemapLog.some((s) => s.url === url)) return;
  await sleep(DELAY_MS);
  const res = await politeFetch(url);
  const xml = await res.text();
  const entry = { url, status: res.status, finalUrl: res.url, type: null, count: 0 };
  sitemapLog.push(entry);
  if (!res.ok) return;
  fs.writeFileSync(path.join(ensureDir(path.join(GLOBAL, 'sitemaps')), new URL(res.url).pathname.replace(/\W+/g, '_') + '.xml'), xml);
  const $ = cheerio.load(xml, { xml: true });
  if ($('sitemapindex').length) {
    entry.type = 'index';
    for (const loc of $('sitemap > loc').map((_, l) => $(l).text().trim()).get()) await readSitemap(loc, depth + 1);
    return;
  }
  entry.type = 'urlset';
  $('url').each((_, u) => {
    const loc = normalizeUrl($(u).children('loc').text().trim());
    if (!loc) return;
    entry.count++;
    sitemapInfo.set(loc, {
      sitemap: res.url,
      lastmod: $(u).children('lastmod').text().trim() || null,
      images: $(u).find('image\\:loc, loc').slice(1).map((_, l) => $(l).text().trim()).get(),
    });
  });
}
const smFromRobots = [...robotsTxt.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
for (const sm of [...smFromRobots, `${SITE}/sitemap.xml`, `${SITE}/sitemap_index.xml`]) await readSitemap(sm);
writeJson(path.join(GLOBAL, 'sitemaps.json'), { sitemaps: sitemapLog, urls: Object.fromEntries(sitemapInfo) });
log(`sitemaps: ${sitemapInfo.size} URLs from ${sitemapLog.length} files`);

// ---------- REST seeds (published items not always in sitemaps) ----------
const restSeeds = new Map();
const restDir = path.join(OUT, 'wp-rest');
if (fs.existsSync(restDir)) {
  for (const f of fs.readdirSync(restDir).filter((f) => !f.startsWith('_') && f.endsWith('.json') && f !== 'media.json')) {
    for (const it of readJson(path.join(restDir, f), [])) {
      const u = it.link && normalizeUrl(it.link);
      if (u && isInternal(u)) restSeeds.set(u, f.replace('.json', ''));
    }
  }
}
log(`REST seeds: ${restSeeds.size}`);

// ---------- queue ----------
const queue = [];
const seen = new Map(); // url -> discoveredVia
const skipped = { robots: [], query: [], file: new Set(), excluded: [] };
const EXCLUDE = /^\/(wp-admin|wp-json|wp-content|wp-includes|xmlrpc\.php|cdn-cgi|wp-login\.php)|\/feed\/?$|\/embed\/?$|\/trackback\/?$/;
function enqueue(raw, via) {
  const u = normalizeUrl(raw);
  if (!u || !isInternal(u) || seen.has(u)) return;
  const p = new URL(u);
  if (isFileUrl(u)) return void skipped.file.add(u);
  seen.set(u, via);
  if (EXCLUDE.test(p.pathname)) return void skipped.excluded.push(u);
  if (p.search) return void skipped.query.push({ url: u, via });
  if (!allowed(u)) return void skipped.robots.push(u);
  queue.push(u);
}
enqueue(`${SITE}/`, 'seed');
for (const u of sitemapInfo.keys()) enqueue(u, 'sitemap');
for (const [u, t] of restSeeds) enqueue(u, `rest:${t}`);

// ---------- browser ----------
const browser = await chromium.launch();
const context = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 900 }, javaScriptEnabled: true });
await context.route('**/*', (route) => {
  const req = route.request();
  let host = '';
  try { host = new URL(req.url()).hostname; } catch { /* ignore */ }
  // Only first-party scripts/styles/xhr; never fire third-party analytics or download images during the page crawl.
  if (!/silverwebbuzz\.com$/.test(host)) return route.abort();
  if (['image', 'media', 'font'].includes(req.resourceType())) return route.abort();
  return route.continue();
});

async function viaPlaywright(url) {
  const page = await context.newPage();
  try {
    const resp = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(800);
    const chain = [];
    for (let r = resp?.request().redirectedFrom(); r; r = r.redirectedFrom()) {
      const rr = await r.response();
      chain.unshift({ url: r.url(), status: rr?.status() ?? null, location: rr ? (await rr.allHeaders()).location || null : null });
    }
    const serverHtml = resp ? await resp.text().catch(() => null) : null;
    return { status: resp?.status() ?? null, finalUrl: page.url(), html: await page.content(), serverHtml, chain, fetchedWith: 'playwright' };
  } finally {
    await page.close();
  }
}

async function viaFetch(url) {
  const chain = [];
  let cur = url;
  for (let i = 0; i < 10; i++) {
    const res = await politeFetch(cur, { redirect: 'manual' });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      const loc = new URL(res.headers.get('location'), cur).toString();
      chain.push({ url: cur, status: res.status, location: loc });
      cur = loc;
      await sleep(DELAY_MS);
      continue;
    }
    const html = await res.text();
    return { status: res.status, finalUrl: cur, html, serverHtml: html, chain, fetchedWith: 'fetch' };
  }
  throw new Error('too many redirects');
}

const gz = (file, s) => s && fs.writeFileSync(file, zlib.gzipSync(s));
const errors = [];
const redirects = [];
let done = 0;
let homeHtml = null;

while (queue.length && done < MAX) {
  const url = queue.shift();
  const file = path.join(PAGES, `${pageFileName(url)}.json`);
  let rec = !args.fresh && readJson(file);
  if (!rec) {
    await sleep(DELAY_MS);
    let r;
    try {
      r = await viaPlaywright(url);
    } catch (e) {
      log(`  playwright failed (${e.message.split('\n')[0]}), falling back to fetch`);
      try {
        await sleep(DELAY_MS);
        r = await viaFetch(url);
      } catch (e2) {
        errors.push({ url, error: String(e2.message || e2) });
        log(`  ERROR ${url}: ${e2.message}`);
        continue;
      }
    }
    const finalNorm = normalizeUrl(r.finalUrl);
    if (r.chain.length && finalNorm !== url) {
      // Redirect: record a stub for the old URL, crawl the target separately.
      rec = {
        url, finalUrl: finalNorm, slug: null, status: r.chain[0].status, pageType: 'redirect',
        redirectChain: r.chain, finalStatus: r.status, fetchedWith: r.fetchedWith, fetchedAt: new Date().toISOString(),
        sitemap: sitemapInfo.get(url) || null,
      };
      redirects.push({ from: url, to: finalNorm, status: r.chain[0].status, hops: r.chain.length, finalStatus: r.status });
      enqueue(finalNorm, `redirect:${url}`);
    } else {
      rec = extractPage({
        url, finalUrl: finalNorm, status: r.status, html: r.html, redirectChain: r.chain,
        sitemapInfo: sitemapInfo.get(url) || null, fetchedWith: r.fetchedWith,
      });
      gz(path.join(RAW, `${pageFileName(url)}.server.html.gz`), r.serverHtml);
      gz(path.join(RAW, `${pageFileName(url)}.rendered.html.gz`), r.html);
    }
    rec.discoveredVia = seen.get(url) || 'seed';
    rec.inSitemap = sitemapInfo.has(url);
    rec.restType = restSeeds.get(url) || null;
    writeJson(file, rec);
  } else {
    if (rec.pageType === 'redirect') redirects.push({ from: url, to: rec.finalUrl, status: rec.status, hops: rec.redirectChain?.length, finalStatus: rec.finalStatus });
  }
  if (url === `${SITE}/` && rec.pageType !== 'redirect') {
    const raw = path.join(RAW, `${pageFileName(url)}.rendered.html.gz`);
    if (fs.existsSync(raw)) homeHtml = zlib.gunzipSync(fs.readFileSync(raw)).toString();
  }
  if (rec.pageType === 'redirect') enqueue(rec.finalUrl, `redirect:${url}`);
  for (const l of rec.links?.internal || []) enqueue(l.href, url);
  done++;
  if (done % 10 === 0 || queue.length === 0) log(`[${done}] queue=${queue.length} last=${url} status=${rec.status} type=${rec.pageType}`);
}

// ---------- globals ----------
log('collecting globals …');
const globals = { collectedAt: new Date().toISOString() };
if (homeHtml) {
  const $ = cheerio.load(homeHtml);
  globals.headerMenus = extractMenus($);
  globals.footer = extractFooter($);
  globals.logo = extractLogo($);
  globals.favicons = $('link[rel*="icon"], link[rel="manifest"], link[rel="mask-icon"]').map((_, l) => ({ rel: $(l).attr('rel'), href: $(l).attr('href'), sizes: $(l).attr('sizes') || null })).get();
  globals.themeColor = $('meta[name="theme-color"]').attr('content') || null;
  globals.siteVerification = $('meta[name$="verification"], meta[name="msvalidate.01"]').map((_, m) => ({ name: $(m).attr('name'), content: $(m).attr('content') })).get();
  globals.homeJsonLd = $('script[type="application/ld+json"]').map((_, s) => $(s).html()).get();
}

// Aggregate across all crawled pages.
const all = fs.readdirSync(PAGES).filter((f) => f.endsWith('.json')).map((f) => readJson(path.join(PAGES, f))).filter(Boolean);
const agg = (fn) => {
  const m = new Map();
  for (const p of all) for (const v of fn(p) || []) m.set(v, (m.get(v) || 0) + 1);
  return Object.fromEntries([...m].sort((a, b) => b[1] - a[1]));
};
globals.contact = {
  tel: agg((p) => p.contact?.tel), mailto: agg((p) => p.contact?.mailto), whatsapp: agg((p) => p.contact?.whatsapp),
};
globals.socialLinks = agg((p) => p.socialLinks);
globals.tracking = {};
for (const p of all) for (const [k, ids] of Object.entries(p.tracking || {})) {
  globals.tracking[k] ??= {};
  for (const id of ids) globals.tracking[k][id] = (globals.tracking[k][id] || 0) + 1;
}
globals.scriptHosts = agg((p) => p.scriptHosts);
globals.layoutVariants = {
  header: agg((p) => (p.layout?.headerHash ? [p.layout.headerHash] : [])),
  footer: agg((p) => (p.layout?.footerHash ? [p.layout.footerHash] : [])),
};
globals.formsSeen = {};
for (const p of all) for (const f of p.forms || []) {
  const key = `${f.plugin}:${f.id || f.formId || f.name || f.index}`;
  globals.formsSeen[key] ??= { plugin: f.plugin, id: f.id, name: f.name, fields: f.fields, pages: [] };
  globals.formsSeen[key].pages.push(p.url);
}
writeJson(path.join(GLOBAL, 'globals.json'), globals);

// ---------- redirect probes (host / scheme / slash variants) ----------
log('probing redirect behaviour …');
const probes = [
  'http://silverwebbuzz.com/', 'http://www.silverwebbuzz.com/', 'https://silverwebbuzz.com/',
  `${SITE}/index.php`, `${SITE}/about-us`, `${SITE}/ABOUT-US/`, `${SITE}/services/laravel-development`,
  `${SITE}/?p=1`, `${SITE}/swb-audit-nonexistent-page-check/`, `${SITE}/sitemap.xml`, `${SITE}/feed/`,
  `${SITE}/wp-sitemap.xml`, `${SITE}/blog/page/2/`, `${SITE}/author/admin/`,
];
const probeResults = [];
for (const p of probes) {
  await sleep(DELAY_MS);
  const chain = [];
  let cur = p;
  let final = null;
  try {
    for (let i = 0; i < 8; i++) {
      const res = await politeFetch(cur, { redirect: 'manual' });
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        chain.push({ url: cur, status: res.status, location: new URL(loc, cur).toString() });
        cur = new URL(loc, cur).toString();
        await sleep(DELAY_MS);
        continue;
      }
      final = { url: cur, status: res.status };
      break;
    }
  } catch (e) {
    final = { url: cur, error: String(e.message) };
  }
  probeResults.push({ probe: p, chain, final });
}
writeJson(path.join(GLOBAL, 'redirects.json'), { observedDuringCrawl: redirects, probes: probeResults });
writeJson(path.join(GLOBAL, 'crawl-log.json'), {
  finishedAt: new Date().toISOString(), crawled: done, pagesOnDisk: all.length, remainingQueue: queue.length,
  errors, skipped: { ...skipped, file: [...skipped.file] }, discovered: seen.size,
});

await browser.close();
log(`done: ${done} pages, ${redirects.length} redirects, ${errors.length} errors, ${skipped.query.length} query URLs skipped, ${skipped.robots.length} robots-blocked`);
