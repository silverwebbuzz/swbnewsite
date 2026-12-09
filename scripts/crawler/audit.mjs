// Build docs/seo-audit.md, docs/page-inventory.csv and docs/url-map.csv from scripts/output.
//   node crawler/audit.mjs                 # includes external link check (HEAD, cached)
//   node crawler/audit.mjs --no-external   # skip external link check
import fs from 'node:fs';
import path from 'node:path';
import { OUT, ROOT, readJson, writeJson, politeFetch, sleep, log } from './lib.mjs';

const DOCS = path.resolve(ROOT, '..', 'docs');
const checkExternal = !process.argv.includes('--no-external');
const pages = fs.readdirSync(path.join(OUT, 'pages')).filter((f) => f.endsWith('.json'))
  .map((f) => readJson(path.join(OUT, 'pages', f))).filter(Boolean)
  .sort((a, b) => a.url.localeCompare(b.url));
const globals = readJson(path.join(OUT, 'global', 'globals.json'), {});
const crawlLog = readJson(path.join(OUT, 'global', 'crawl-log.json'), {});
const redirects = readJson(path.join(OUT, 'global', 'redirects.json'), {});
const sitemaps = readJson(path.join(OUT, 'global', 'sitemaps.json'), { urls: {} });
const robotsTxt = fs.readFileSync(path.join(OUT, 'global', 'robots.txt'), 'utf8');
const media = readJson(path.join(OUT, 'media', 'manifest.json'), { items: [] });
const rest = Object.fromEntries(fs.readdirSync(path.join(OUT, 'wp-rest')).filter((f) => !f.startsWith('_'))
  .map((f) => [f.replace('.json', ''), readJson(path.join(OUT, 'wp-rest', f), [])]));

const byUrl = new Map(pages.map((p) => [p.url, p]));
const content = pages.filter((p) => p.pageType !== 'redirect');
const ok = content.filter((p) => p.status === 200);
const indexable = ok.filter((p) => !/noindex/i.test(p.metaRobots || ''));
const rel = (u) => u.replace('https://www.silverwebbuzz.com', '') || '/';
const md = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const len = (s) => (s ? [...s].length : 0);
const count = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const groupDupes = (arr, fn) => {
  const m = new Map();
  for (const p of arr) { const k = (fn(p) || '').trim().toLowerCase(); if (k) m.set(k, [...(m.get(k) || []), p]); }
  return [...m.values()].filter((g) => g.length > 1).sort((a, b) => b.length - a.length);
};

// ---- link health ----
const statusOf = (u) => byUrl.get(u)?.status ?? null;
const brokenInternal = [];
const linksToRedirects = new Map();
for (const p of content) {
  for (const l of p.links?.internal || []) {
    if (l.isFile) continue;
    const target = byUrl.get(l.href);
    if (!target) continue;
    if (target.pageType === 'redirect') linksToRedirects.set(l.href, (linksToRedirects.get(l.href) || new Set()).add(p.url));
    else if (target.status >= 400) brokenInternal.push({ from: p.url, to: l.href, status: target.status, text: l.text, region: l.region });
  }
}
// Internal file links / images that failed to download.
const mediaFailed = media.items.filter((m) => !m.ok);

// External links (cached so re-runs are cheap).
const extCacheFile = path.join(OUT, 'global', 'external-links.json');
const extCache = readJson(extCacheFile, {});
const extLinks = new Map();
for (const p of content) for (const l of p.links?.external || []) {
  if (!/^https?:/.test(l.href)) continue;
  extLinks.set(l.href, (extLinks.get(l.href) || new Set()).add(p.url));
}
if (checkExternal) {
  let i = 0;
  for (const u of extLinks.keys()) {
    if (extCache[u]) continue;
    i++;
    await sleep(300);
    try {
      let r = await politeFetch(u, { method: 'HEAD', redirect: 'follow', timeout: 20000 });
      if (r.status === 405 || r.status === 403 || r.status === 404) r = await politeFetch(u, { method: 'GET', redirect: 'follow', timeout: 20000 });
      extCache[u] = { status: r.status, finalUrl: r.url, checkedAt: new Date().toISOString() };
    } catch (e) {
      extCache[u] = { status: null, error: String(e.cause?.code || e.message), checkedAt: new Date().toISOString() };
    }
    if (i % 50 === 0) { log(`external checked ${i}`); writeJson(extCacheFile, extCache); }
  }
  writeJson(extCacheFile, extCache);
}
const SOCIAL_BLOCKERS = /linkedin\.com|instagram\.com|facebook\.com|twitter\.com|x\.com|clutch\.co|upwork\.com/;
const brokenExternal = [...extLinks.entries()].map(([u, from]) => ({ url: u, from: [...from], ...(extCache[u] || {}) }))
  .filter((e) => e.status === null || e.status >= 400)
  .map((e) => ({ ...e, likelyBotBlock: SOCIAL_BLOCKERS.test(e.url) && [403, 999, 429, 400].includes(e.status) }));

// ---- per-page issues ----
const missingTitle = ok.filter((p) => !p.title);
const missingDesc = indexable.filter((p) => !p.metaDescription);
const dupTitles = groupDupes(indexable, (p) => p.title);
const dupDescs = groupDupes(indexable, (p) => p.metaDescription);
const longTitle = indexable.filter((p) => len(p.title) > 60);
const shortTitle = indexable.filter((p) => p.title && len(p.title) < 30);
const longDesc = indexable.filter((p) => len(p.metaDescription) > 160);
const shortDesc = indexable.filter((p) => p.metaDescription && len(p.metaDescription) < 70);
const noH1 = indexable.filter((p) => !(p.h1 || []).length);
const multiH1 = indexable.filter((p) => (p.h1 || []).length > 1);
const THIN = 300;
const thin = indexable.filter((p) => !['category'].includes(p.pageType) && p.wordCount < THIN).sort((a, b) => a.wordCount - b.wordCount);
const canonMismatch = ok.filter((p) => p.canonical && p.canonical !== p.url);
const noCanon = indexable.filter((p) => !p.canonical);
const noindex = ok.filter((p) => /noindex/i.test(p.metaRobots || ''));
const invalidLd = ok.filter((p) => (p.jsonLd || []).some((j) => !j.valid));
const notInSitemap = indexable.filter((p) => !p.inSitemap && p.canonical === p.url);
const sitemapBad = Object.keys(sitemaps.urls || {}).map((u) => byUrl.get(u) || { url: u, status: 'not crawled' })
  .filter((p) => p.status !== 200 || p.pageType === 'redirect' || /noindex/i.test(p.metaRobots || ''));
const suspicious = ok.filter((p) => /(dummy|copy|test|newone|sample|demo-page)(\/|$|-)|-(old|new)\/?$/i.test(new URL(p.url).pathname));
const missingOg = indexable.filter((p) => !p.openGraph?.['og:image']);

// Alt text: unique images (by src) in non-chrome regions with missing/empty alt.
const altMap = new Map();
for (const p of ok) for (const i of p.images || []) {
  if (i.background || ['header', 'footer'].includes(i.region)) continue;
  const e = altMap.get(i.src) || { src: i.src, pages: new Set(), missing: 0, empty: 0 };
  e.pages.add(p.url);
  if (i.alt === null) e.missing++; else if (!i.alt.trim()) e.empty++;
  altMap.set(i.src, e);
}
const noAlt = [...altMap.values()].filter((e) => e.missing || e.empty);
const noAltByPage = ok.map((p) => ({ url: p.url, n: (p.images || []).filter((i) => !i.background && !['header', 'footer'].includes(i.region) && !(i.alt || '').trim()).length, total: (p.images || []).filter((i) => !i.background).length }))
  .filter((x) => x.n).sort((a, b) => b.n - a.n);
const chromeNoAlt = new Set();
for (const p of ok) for (const i of p.images || []) if (['header', 'footer'].includes(i.region) && !(i.alt || '').trim()) chromeNoAlt.add(i.src);

// ---- URL map ----
const redirectMap = new Map((redirects.observedDuringCrawl || []).map((r) => [r.from, r]));
const urlMap = pages.map((p) => {
  if (p.pageType === 'redirect') return { old: p.url, new: p.finalUrl, action: `keep ${p.status} redirect`, type: 'redirect', status: p.status };
  if (p.status >= 400) return { old: p.url, new: '', action: 'review (returns ' + p.status + ')', type: p.pageType, status: p.status };
  // Duplicate served at a variant URL (e.g. uppercase) whose canonical is another live page: redirect it.
  const canon = p.canonical && byUrl.get(p.canonical);
  if (canon && canon !== p && canon.status === 200) return { old: p.url, new: p.canonical, action: '301 to canonical (duplicate URL)', type: p.pageType, status: p.status };
  if (suspicious.includes(p)) return { old: p.url, new: p.url, action: 'keep URL – review (test/duplicate-looking page)', type: p.pageType, status: p.status };
  if (noindex.includes(p)) return { old: p.url, new: p.url, action: 'keep URL, keep noindex – review', type: p.pageType, status: p.status };
  return { old: p.url, new: p.url, action: 'keep same URL', type: p.pageType, status: p.status };
});
for (const r of redirects.probes || []) if (r.chain?.length && !redirectMap.has(r.probe)) urlMap.push({ old: r.probe, new: r.final?.url || '', action: `keep ${r.chain[0].status} (server-level rule)`, type: 'redirect', status: r.chain[0].status });

// ---- write CSVs ----
const csv = (rows, cols) => [cols.join(',')].concat(rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(','))).join('\n');
fs.mkdirSync(DOCS, { recursive: true });
fs.writeFileSync(path.join(DOCS, 'page-inventory.csv'), csv(pages.map((p) => ({
  url: p.url, type: p.pageType, status: p.status, final_url: p.finalUrl, in_sitemap: p.inSitemap, discovered_via: p.discoveredVia,
  wp_id: p.wp?.id, wp_post_type: p.wp?.postType, title: p.title, title_len: len(p.title), description: p.metaDescription,
  description_len: len(p.metaDescription), robots: p.metaRobots, canonical: p.canonical, h1: (p.h1 || []).join(' || '),
  h1_count: (p.h1 || []).length, words: p.wordCount, images: (p.images || []).length, forms: (p.forms || []).map((f) => f.plugin).join(' '),
  schema: (p.jsonLdTypes || []).join(' '), published: p.dates?.published, modified: p.dates?.modified, author: p.author,
  categories: (p.categories || []).join('; '), tags: (p.tags || []).join('; '),
})), ['url', 'type', 'status', 'final_url', 'in_sitemap', 'discovered_via', 'wp_id', 'wp_post_type', 'title', 'title_len', 'description', 'description_len', 'robots', 'canonical', 'h1', 'h1_count', 'words', 'images', 'forms', 'schema', 'published', 'modified', 'author', 'categories', 'tags']));
fs.writeFileSync(path.join(DOCS, 'url-map.csv'), csv(urlMap, ['old', 'new', 'action', 'type', 'status']));

// ---- markdown ----
const L = [];
const h = (s) => L.push('', s, '');
const list = (arr, fn, max = 50) => { arr.slice(0, max).forEach((x) => L.push(`- ${fn(x)}`)); if (arr.length > max) L.push(`- … and ${arr.length - max} more (see CSV)`); if (!arr.length) L.push('- None found.'); };
const types = count(pages, (p) => p.pageType);
const statuses = count(pages, (p) => p.status);
const crawlDate = (crawlLog.finishedAt || new Date().toISOString()).slice(0, 10);

L.push('# SEO audit: silverwebbuzz.com (current WordPress site)', '');
L.push(`Crawled ${crawlDate} with \`scripts/crawler\` (Playwright, robots.txt respected, 1 s delay). Raw data: \`scripts/output/\`. Full tables: [page-inventory.csv](page-inventory.csv), [url-map.csv](url-map.csv).`);
h('## 1. Summary');
L.push('| Metric | Count |', '|---|---|');
L.push(`| URLs crawled (all) | ${pages.length} |`);
L.push(`| Pages returning 200 | ${ok.length} |`);
L.push(`| Indexable (200, not noindex) | ${indexable.length} |`);
L.push(`| Redirecting URLs found | ${pages.filter((p) => p.pageType === 'redirect').length} |`);
L.push(`| 4xx / 5xx | ${content.filter((p) => p.status >= 400).length} |`);
L.push(`| URLs listed in sitemaps | ${Object.keys(sitemaps.urls || {}).length} |`);
L.push(`| Query-string URLs seen in links (not crawled) | ${(crawlLog.skipped?.query || []).length} |`);
L.push(`| Media files downloaded | ${media.items.filter((m) => m.ok).length} / ${media.items.length} (${(media.items.reduce((s, m) => s + (m.bytes || 0), 0) / 1e6).toFixed(0)} MB) |`);
L.push(`| WP media library items | ${(rest.media || []).length} |`);
L.push(`| Crawl errors | ${(crawlLog.errors || []).length} |`);
h('### By page type');
L.push('| Type | Count |', '|---|---|');
Object.entries(types).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => L.push(`| ${k} | ${v} |`));
h('### By HTTP status');
L.push('| Status | Count |', '|---|---|');
Object.entries(statuses).forEach(([k, v]) => L.push(`| ${k} | ${v} |`));
h('### WordPress content (REST API)');
L.push('| Collection | Items |', '|---|---|');
Object.entries(rest).forEach(([k, v]) => L.push(`| ${k} | ${Array.isArray(v) ? v.length : '-'} |`));

h('## 2. Issues at a glance');
L.push('| Check | Pages affected |', '|---|---|');
const rows = [
  ['Missing `<title>`', missingTitle.length], ['Duplicate titles (groups / pages)', `${dupTitles.length} / ${dupTitles.flat().length}`],
  ['Title > 60 chars', longTitle.length], ['Title < 30 chars', shortTitle.length],
  ['Missing meta description', missingDesc.length], ['Duplicate descriptions (groups / pages)', `${dupDescs.length} / ${dupDescs.flat().length}`],
  ['Description > 160 chars', longDesc.length], ['Description < 70 chars', shortDesc.length],
  ['No H1', noH1.length], ['More than one H1', multiH1.length],
  [`Thin content (< ${THIN} words, excl. listings)`, thin.length],
  ['Content images without alt text (unique images)', noAlt.length], ['Header/footer images without alt (unique)', chromeNoAlt.size],
  ['Broken internal links (links / unique targets)', `${brokenInternal.length} / ${new Set(brokenInternal.map((b) => b.to)).size}`],
  ['Internal links pointing to a redirect (unique targets)', linksToRedirects.size],
  ['Broken external links (unique, excl. likely bot-blocks)', brokenExternal.filter((b) => !b.likelyBotBlock).length],
  ['Media files that failed to download', mediaFailed.length],
  ['Canonical points elsewhere', canonMismatch.length], ['Missing canonical', noCanon.length], ['noindex pages', noindex.length],
  ['Invalid JSON-LD blocks', invalidLd.length], ['Missing og:image', missingOg.length],
  ['Indexable pages not in any sitemap', notInSitemap.length], ['Sitemap URLs that are not 200/indexable', sitemapBad.length],
  ['Test / duplicate-looking pages live', suspicious.length],
];
rows.forEach(([k, v]) => L.push(`| ${k} | ${v} |`));

h('## 3. Page inventory');
L.push('All crawled URLs. `T`/`D` = title/description length; `W` = words in main content.', '');
L.push('| # | URL | Type | Status | Title | T | D | H1 | W | Sitemap |', '|---|---|---|---|---|---|---|---|---|---|');
pages.forEach((p, i) => L.push(`| ${i + 1} | ${md(rel(p.url))} | ${p.pageType} | ${p.status}${p.pageType === 'redirect' ? ` → ${md(rel(p.finalUrl))}` : ''} | ${md((p.title || '').slice(0, 70))} | ${len(p.title)} | ${len(p.metaDescription)} | ${(p.h1 || []).length} | ${p.wordCount ?? ''} | ${p.inSitemap ? 'yes' : 'no'} |`));

h('## 4. Titles and descriptions');
h('### Missing meta description');
list(missingDesc, (p) => `${rel(p.url)} (${p.pageType})`, 200);
h('### Duplicate titles');
dupTitles.forEach((g) => { L.push(`- "${md(g[0].title)}"`); g.forEach((p) => L.push(`  - ${rel(p.url)}`)); });
if (!dupTitles.length) L.push('- None found.');
h('### Duplicate descriptions');
dupDescs.forEach((g) => { L.push(`- "${md(g[0].metaDescription.slice(0, 120))}…"`); g.forEach((p) => L.push(`  - ${rel(p.url)}`)); });
if (!dupDescs.length) L.push('- None found.');
h('### Titles over 60 characters');
list(longTitle, (p) => `${rel(p.url)} (${len(p.title)}): ${md(p.title)}`);
h('### Descriptions over 160 characters');
list(longDesc, (p) => `${rel(p.url)} (${len(p.metaDescription)})`);
h('### H1 problems');
L.push('**No H1:**'); list(noH1, (p) => rel(p.url));
L.push('', '**Multiple H1:**'); list(multiH1, (p) => `${rel(p.url)}: ${p.h1.map((x) => `"${md(x.slice(0, 50))}"`).join(', ')}`);

h('## 5. Images and alt text');
L.push(`${noAlt.length} unique content images have no alt text (or an empty one); ${chromeNoAlt.size} more in the header/footer. Worst pages:`, '');
list(noAltByPage, (x) => `${rel(x.url)}: ${x.n} of ${x.total} images`, 30);
L.push('', 'The full list per image is reproducible from `scripts/output/pages/*.json` (`images[].alt`). In the new CMS alt text is a required field, so these will be filled in during migration review.');

h('## 6. Broken links');
h('### Internal');
const biGroup = Object.entries(brokenInternal.reduce((m, b) => { (m[b.to] ||= []).push(b); return m; }, {}));
biGroup.forEach(([to, bs]) => L.push(`- ${rel(to)} (HTTP ${bs[0].status}) linked from ${bs.length} place(s), e.g. ${[...new Set(bs.map((b) => rel(b.from)))].slice(0, 3).join(', ')}`));
if (!biGroup.length) L.push('- None found.');
h('### Internal links that go through a redirect');
list([...linksToRedirects.entries()], ([u, from]) => `${rel(u)} → ${rel(byUrl.get(u).finalUrl)} (linked from ${from.size} page(s))`);
h('### External');
list(brokenExternal.filter((b) => !b.likelyBotBlock), (b) => `${md(b.url)}: ${b.status ?? b.error} (on ${b.from.length} page(s), e.g. ${rel(b.from[0])})`, 80);
const bb = brokenExternal.filter((b) => b.likelyBotBlock);
if (bb.length) L.push('', `${bb.length} social/profile links returned 4xx/999 to the checker. These sites block bots, so they are probably fine. Check them by hand.`);
h('### Media that could not be downloaded');
list(mediaFailed, (m) => `${md(m.url)}: ${m.status ?? m.error} (${m.sources.slice(0, 2).join(', ')})`, 60);

h('## 7. Thin pages');
L.push(`Indexable, non-listing pages with fewer than ${THIN} words in the main content.`, '');
list(thin, (p) => `${rel(p.url)} (${p.pageType}): ${p.wordCount} words`, 100);

h('## 8. Indexing, canonicals, sitemaps, schema');
h('### noindex pages'); list(noindex, (p) => `${rel(p.url)}: \`${p.metaRobots}\``);
h('### Canonical points to another URL'); list(canonMismatch, (p) => `${rel(p.url)} → ${md(p.canonical)}`);
h('### Indexable but not in any sitemap'); list(notInSitemap, (p) => `${rel(p.url)} (${p.pageType}, via ${p.discoveredVia?.startsWith('http') ? 'link' : p.discoveredVia})`, 100);
h('### Sitemap entries that are not 200 + indexable'); list(sitemapBad, (p) => `${rel(p.url)}: ${p.status}${p.pageType === 'redirect' ? ' → ' + rel(p.finalUrl) : ''}${/noindex/.test(p.metaRobots || '') ? ' noindex' : ''}`);
h('### Test / duplicate-looking pages that are live'); list(suspicious, (p) => `${rel(p.url)}: "${md(p.title)}" (${p.inSitemap ? 'in sitemap' : 'not in sitemap'})`);
h('### Structured data');
L.push('| Schema type | Pages |', '|---|---|');
Object.entries(count(ok.flatMap((p) => p.jsonLdTypes || []), (t) => t)).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => L.push(`| ${k} | ${v} |`));
L.push('', `Invalid JSON-LD blocks on: ${invalidLd.map((p) => rel(p.url)).join(', ') || 'none'}.`);
L.push(`hreflang: ${ok.some((p) => p.hreflang?.length) ? 'present on some pages' : 'not used anywhere (single-language site)'}.`);

h('## 9. Global items');
L.push(`- **Logo (keep exactly as is):** ${globals.logo?.header?.src} (alt "${globals.logo?.header?.alt}"; same file in footer).`);
L.push(`- **Favicons:** ${(globals.favicons || []).map((f) => `${f.rel} ${f.sizes || ''}`).join('; ')}`);
L.push(`- **Header menu:** ${(globals.headerMenus?.[0]?.items || []).map((i) => `${i.label} (${i.children.length + i.megaMenuLinks.length} sub-links)`).join(' · ')}. Full tree in \`output/global/globals.json\`.`);
L.push(`- **Footer groups:** ${(globals.footer?.groups || []).map((g) => `${g.heading || '(untitled)'}: ${g.links.length} links`).join(' · ')}`);
L.push(`- **Phones:** ${Object.keys(globals.contact?.tel || {}).join(', ')} · **Email:** ${Object.keys(globals.contact?.mailto || {}).join(', ')} · **WhatsApp:** ${Object.keys(globals.contact?.whatsapp || {}).join(', ')}`);
L.push(`- **Social:** ${Object.keys(globals.socialLinks || {}).filter((u) => !/wa\.me/.test(u)).join(' · ')}`);
L.push(`- **Tracking found:** ${Object.entries(globals.tracking || {}).map(([k, v]) => `${k}: ${Object.keys(v).join(', ')}`).join(' · ')}`);
L.push(`- **Third-party script hosts:** ${Object.keys(globals.scriptHosts || {}).join(', ')}`);
L.push(`- **Header/footer variants:** ${Object.keys(globals.layoutVariants?.header || {}).length} header, ${Object.keys(globals.layoutVariants?.footer || {}).length} footer variants across pages.`);
L.push(`- **Forms:** ${Object.values(globals.formsSeen || {}).filter((f) => f.plugin !== 'search').map((f) => `${f.plugin} \`${f.id || f.name || '?'}\` (${f.fields.filter((x) => x.type !== 'hidden').length} fields, ${f.pages.length} pages)`).join('; ')}`);
h('### robots.txt (current)');
L.push('```', robotsTxt.trim(), '```');
L.push('', 'Notes: the last line (`https://silverwebbuzz.com/spam-url.txt`) is not a valid directive and should be removed. `Disallow: /?` blocks every query-string URL on the home page. The `Sitemap:` line correctly points at the Yoast index.');
h('### Existing redirect behaviour');
L.push('| Request | Result |', '|---|---|');
(redirects.probes || []).forEach((r) => L.push(`| ${md(r.probe)} | ${r.chain.map((c) => c.status).join(' → ') || ''}${r.chain.length ? ' → ' : ''}${r.final?.status ?? r.final?.error} ${r.chain.length ? md(rel(r.final?.url || '')) : ''} |`));
L.push('', `Redirects met during the crawl: ${(redirects.observedDuringCrawl || []).length}. Plugin-level redirect rules (e.g. Yoast Premium/Redirection) are not publicly readable; please export them from WP admin so none are lost.`);

h('### Malformed links (query-string / relative mistakes)');
const qPatterns = Object.entries(count(crawlLog.skipped?.query || [], (q) => q.url.replace(/^https:\/\/www\.silverwebbuzz\.com\/(.*\/)?/, ''))).sort((a, b) => b[1] - a[1]);
list(qPatterns, ([pat, n]) => `\`${md(pat)}\` on ${n} page(s)${/koradiya/.test(pat) ? ': Skype link written as `href="bhavik.koradiya?chat"`, missing the `skype:` scheme, so it resolves to a broken relative URL on every page' : ''}`);
h('### Email addresses and phone numbers published');
L.push('| Address | Pages |', '|---|---|');
Object.entries(globals.contact?.mailto || {}).forEach(([k, v]) => L.push(`| ${md(k)} | ${v} |`));
Object.entries(globals.contact?.tel || {}).forEach(([k, v]) => L.push(`| tel: ${md(k)} | ${v} |`));
L.push('', 'Personal/Gmail addresses and misspellings (e.g. `silverewbbuzz`) should be replaced by the official address. Every published address is a spam target.');

h('## 10. URL map (old → new)');
L.push('Default: keep every URL exactly as it is. The full list is in [url-map.csv](url-map.csv).', '');
L.push('| Action | URLs |', '|---|---|');
Object.entries(count(urlMap, (r) => r.action)).forEach(([k, v]) => L.push(`| ${k} | ${v} |`));
L.push('', 'URLs that need your decision:', '');
list(urlMap.filter((r) => /review/.test(r.action)), (r) => `${rel(r.old)}: ${r.action}`, 100);

fs.writeFileSync(path.join(DOCS, 'seo-audit.md'), L.join('\n') + '\n');
writeJson(path.join(OUT, 'audit-summary.json'), {
  pages: pages.length, ok: ok.length, indexable: indexable.length, types, statuses,
  issues: Object.fromEntries(rows.map(([k, v]) => [k, v])),
});
log(`audit written: ${pages.length} URLs; docs/seo-audit.md, page-inventory.csv, url-map.csv`);
