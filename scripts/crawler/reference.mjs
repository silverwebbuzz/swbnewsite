// Structural research crawl of reference sites (layout patterns only).
// Captures IA, page templates, section order, CTA labels, form fields, SEO patterns and screenshots.
// Deliberately does NOT store body text or download images: their content must not be reused.
//
//   node crawler/reference.mjs avyanco.com
//   node crawler/reference.mjs virtuzone.com --posts-sample=15
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import robotsParser from 'robots-parser';
import { chromium } from 'playwright';
import { OUT, sleep, ensureDir, writeJson, readJson, log, sha1 } from './lib.mjs';

const host = process.argv[2];
if (!host) throw new Error('usage: reference.mjs <host>');
const args = Object.fromEntries(process.argv.slice(3).map((a) => a.replace(/^--/, '').split('=')));
const POSTS_SAMPLE = Number(args['posts-sample'] || 12);
const SHOTS_PER_TEMPLATE = Number(args['shots-per-template'] || 2);
const BASE = `https://${host}`;
const UA = 'Mozilla/5.0 (compatible; SWB-Research/1.0; layout research, 1 req/s)';
const DIR = ensureDir(path.join(OUT, 'reference', host));
const PAGES = ensureDir(path.join(DIR, 'pages'));
const SHOTS = ensureDir(path.join(DIR, 'shots'));
const TRACKERS = /google-analytics|googletagmanager|doubleclick|facebook\.net|connect\.facebook|hotjar|clarity\.ms|hs-scripts|hs-analytics|hubspot|tiktok|linkedin\.com\/px|snap\.licdn|bing\.com\/bat|criteo|taboola|outbrain|segment\.|mixpanel|intercom|zopim|zendesk|tawk|crisp|livechat|freshchat|hotjar|fullstory|mouseflow|yandex/i;

const get = async (u) => {
  const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) });
  return { status: r.status, text: await r.text() };
};

// robots + sitemaps
const robotsTxt = (await get(`${BASE}/robots.txt`)).text;
fs.writeFileSync(path.join(DIR, 'robots.txt'), robotsTxt);
const robots = robotsParser(`${BASE}/robots.txt`, robotsTxt);
const urls = new Map(); // url -> { sitemap }
async function sitemap(u, depth = 0) {
  if (depth > 3) return;
  await sleep(1000);
  const { text } = await get(u);
  const $ = cheerio.load(text, { xml: true });
  if ($('sitemapindex').length) {
    for (const l of $('sitemap > loc').map((_, e) => $(e).text().trim()).get()) await sitemap(l, depth + 1);
  } else {
    $('url > loc').each((_, e) => urls.set($(e).text().trim(), { sitemap: u.split('/').pop() }));
  }
}
for (const sm of [...robotsTxt.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1])) await sitemap(sm);
log(`${host}: ${urls.size} sitemap URLs`);

// Blog posts: everything is inventoried (title/H1/headings via light fetch); only a sample is rendered.
const isPost = (u, sm) => /post-sitemap|blog-sitemap/.test(sm) || /\/blog\/[^/]+\/?$/.test(new URL(u).pathname);
const all = [...urls.entries()].filter(([u]) => robots.isAllowed(u, 'SWB-Research') !== false);
const posts = all.filter(([u, i]) => isPost(u, i.sitemap)).map(([u]) => u);
const rendered = all.filter(([u, i]) => !isPost(u, i.sitemap)).map(([u]) => u);
rendered.push(...posts.slice(0, POSTS_SAMPLE));
if (!rendered.includes(`${BASE}/`)) rendered.unshift(`${BASE}/`);

const templateOf = (u) => {
  const segs = new URL(u).pathname.split('/').filter(Boolean);
  return segs.length <= 1 ? (segs[0] ? 'top-level' : 'home') : segs.slice(0, -1).join('/') + '/*';
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 900 } });
await ctx.route('**/*', (r) => (TRACKERS.test(r.request().url()) ? r.abort() : r.continue()));
const mobile = await browser.newContext({ userAgent: UA, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await mobile.route('**/*', (r) => (TRACKERS.test(r.request().url()) ? r.abort() : r.continue()));

async function autoScroll(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 800) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
}

// In-page structural analysis (runs in the browser). Returns structure, never paragraphs.
function analyse() {
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const words = (s) => (s ? s.split(' ').length : 0);
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.height > 0 && r.width > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const meta = (n) => document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.content || null;
  const header = document.querySelector('header, [role=banner]');
  const footer = [...document.querySelectorAll('footer, [role=contentinfo]')].pop();
  let root = document.querySelector('main') || document.body;
  // Descend through single-child wrappers.
  for (let i = 0; i < 8; i++) {
    const kids = [...root.children].filter((k) => vis(k) && k.getBoundingClientRect().height > 40 && k !== header && k !== footer && !k.contains(header));
    if (kids.length === 1) root = kids[0]; else break;
  }
  const sections = [...root.children].filter((k) => vis(k) && k.getBoundingClientRect().height > 60 && k !== header && k !== footer && !(header && k.contains(header)) && !(footer && k.contains(footer)));
  const classify = (s, idx) => {
    const t = txt(s).toLowerCase();
    const has = (sel) => s.querySelector(sel);
    if (idx === 0 && has('h1')) return 'hero';
    if (has('form')) return 'form';
    if (has('details, [aria-expanded], .accordion, [class*=faq], [class*=accordion]') && /faq|question|\?/.test(t)) return 'faq';
    if (has('table')) return 'table';
    if (/testimonial|review|what our clients|trustpilot|google reviews|★/.test(t)) return 'testimonials';
    if (/step|how it works|process/.test(t) && /\b(1|01|one)\b/.test(t)) return 'steps';
    if (/aed|price|pricing|package|starting from|per year/.test(t) && s.querySelectorAll('a, button').length >= 2) return 'pricing';
    if (s.querySelectorAll('img').length >= 6 && words(txt(s)) < 60) return 'logo-strip';
    if (/\d+[k+%]|\d{2,}\+/.test(t) && words(txt(s)) < 80) return 'stats';
    return 'content';
  };
  const cards = (s) => {
    // Largest group of siblings sharing a class signature = repeated cards.
    let best = 0;
    s.querySelectorAll('*').forEach((p) => {
      const kids = [...p.children].filter(vis);
      if (kids.length < 3) return;
      const sig = {};
      kids.forEach((k) => { const c = k.tagName + '.' + [...k.classList].slice(0, 2).join('.'); sig[c] = (sig[c] || 0) + 1; });
      best = Math.max(best, ...Object.values(sig));
    });
    return best >= 3 ? best : 0;
  };
  const btnSel = 'a[class*=btn], a[class*=button], button, a[role=button], .elementor-button, input[type=submit]';
  const outSections = sections.map((s, i) => {
    const r = s.getBoundingClientRect();
    const h = s.querySelector('h1, h2, h3');
    const bg = getComputedStyle(s).backgroundColor;
    return {
      index: i,
      kind: classify(s, i),
      heading: h ? { level: Number(h.tagName[1]), text: txt(h).slice(0, 120) } : null,
      subheadings: [...s.querySelectorAll('h2, h3, h4')].slice(0, 12).map((x) => `${x.tagName}: ${txt(x).slice(0, 80)}`),
      height: Math.round(r.height),
      repeatedItems: cards(s),
      images: s.querySelectorAll('img, picture, svg').length,
      ctas: [...new Set([...s.querySelectorAll(btnSel)].filter(vis).map(txt).filter(Boolean))].slice(0, 6),
      forms: [...s.querySelectorAll('form')].map((f) => [...f.querySelectorAll('input, select, textarea')].filter((x) => !['hidden', 'submit'].includes(x.type)).map((x) => x.getAttribute('placeholder') || x.getAttribute('aria-label') || x.name || x.type)),
      words: words(txt(s)),
      background: bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : null,
      hasVideo: !!s.querySelector('video, iframe[src*=youtube], iframe[src*=vimeo]'),
    };
  });
  const menu = (el) => el ? [...el.querySelectorAll('nav a, a')].filter((a) => a.href && !a.href.startsWith('javascript')).map((a) => ({ label: txt(a).slice(0, 60), href: a.href })).filter((a) => a.label) : [];
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => {
    try { const j = JSON.parse(s.textContent); const out = []; const walk = (n) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk); if (n['@type']) out.push([].concat(n['@type']).join('/')); if (n['@graph']) walk(n['@graph']); }; walk(j); return out; } catch { return ['INVALID']; }
  });
  return {
    title: document.title,
    description: meta('description'),
    robots: meta('robots'),
    canonical: document.querySelector('link[rel=canonical]')?.href || null,
    ogImage: !!meta('og:image'),
    lang: document.documentElement.lang,
    hreflang: [...document.querySelectorAll('link[hreflang]')].map((l) => l.hreflang),
    schema: [...new Set(ld)],
    headings: [...document.querySelectorAll('h1, h2, h3')].filter(vis).map((h) => `${h.tagName}: ${txt(h).slice(0, 100)}`),
    wordCount: words(txt(root)),
    pageHeight: document.body.scrollHeight,
    sections: outSections,
    headerLinks: menu(header).slice(0, 150),
    footerLinks: menu(footer).slice(0, 200),
    stickyHeader: header ? ['fixed', 'sticky'].includes(getComputedStyle(header).position) : null,
    floatingWidgets: [...document.querySelectorAll('a[href*="wa.me"], a[href*="whatsapp"], [class*=whatsapp], [class*=chat]')].filter(vis).length,
    fonts: [...new Set([...document.querySelectorAll('h1, h2, p, a, button')].slice(0, 80).map((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim()))],
  };
}

const shotsTaken = {};
let n = 0;
for (const url of rendered) {
  const file = path.join(PAGES, `${sha1(url).slice(0, 10)}-${(new URL(url).pathname.replace(/\W+/g, '_') || 'home').slice(0, 80)}.json`);
  if (readJson(file)) continue;
  await sleep(1000);
  const page = await ctx.newPage();
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForLoadState('load', { timeout: 20000 }).catch(() => {});
    await autoScroll(page);
    await page.waitForTimeout(600);
    const data = await page.evaluate(analyse);
    const tpl = templateOf(url);
    const rec = { url, finalUrl: page.url(), status: resp?.status() ?? null, template: tpl, sitemap: urls.get(url)?.sitemap || null, ...data };
    shotsTaken[tpl] = shotsTaken[tpl] || 0;
    if (shotsTaken[tpl] < SHOTS_PER_TEMPLATE) {
      const base = path.join(SHOTS, path.basename(file, '.json'));
      await page.screenshot({ path: `${base}.desktop.jpg`, fullPage: true, type: 'jpeg', quality: 60 }).catch(() => {});
      const m = await mobile.newPage();
      await m.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
      await autoScroll(m).catch(() => {});
      await m.screenshot({ path: `${base}.mobile.jpg`, fullPage: true, type: 'jpeg', quality: 55 }).catch(() => {});
      await m.close();
      rec.screenshots = [`${path.basename(base)}.desktop.jpg`, `${path.basename(base)}.mobile.jpg`];
      shotsTaken[tpl]++;
    }
    writeJson(file, rec);
  } catch (e) {
    writeJson(file, { url, error: String(e.message).split('\n')[0] });
  } finally {
    await page.close();
  }
  if (++n % 10 === 0) log(`${host} rendered ${n}/${rendered.length}`);
}

// Light inventory of every blog post (title, H1, H2s, date, word count). No body text stored.
const inv = readJson(path.join(DIR, 'posts-inventory.json'), {});
for (const u of posts) {
  if (inv[u]) continue;
  await sleep(1000);
  try {
    const { status, text } = await get(u);
    const $ = cheerio.load(text);
    $('script, style, noscript, header, footer, nav').remove();
    const body = $('article').first().length ? $('article').first() : $('main').first().length ? $('main').first() : $('body');
    inv[u] = {
      status, title: $('title').text().trim(), description: $('meta[name=description]').attr('content') || null,
      h1: $('h1').first().text().trim(), h2: $('h2').map((_, h) => $(h).text().trim()).get().slice(0, 25),
      published: $('meta[property="article:published_time"]').attr('content') || null,
      modified: $('meta[property="article:modified_time"]').attr('content') || null,
      words: body.text().replace(/\s+/g, ' ').trim().split(' ').length,
    };
  } catch (e) {
    inv[u] = { error: String(e.message) };
  }
  if (Object.keys(inv).length % 50 === 0) { writeJson(path.join(DIR, 'posts-inventory.json'), inv); log(`${host} posts ${Object.keys(inv).length}/${posts.length}`); }
}
writeJson(path.join(DIR, 'posts-inventory.json'), inv);
writeJson(path.join(DIR, 'summary.json'), { host, crawledAt: new Date().toISOString(), sitemapUrls: urls.size, rendered: rendered.length, posts: posts.length });
await browser.close();
log(`${host} done`);
