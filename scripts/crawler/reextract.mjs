// Re-run extraction for every crawled page from output/raw/*.rendered.html.gz (no network).
// Use after improving extract.mjs. Crawl metadata (status, redirects, discovery) is preserved.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { OUT, readJson, writeJson, log } from './lib.mjs';
import { extractPage } from './extract.mjs';

const PAGES = path.join(OUT, 'pages');
const RAW = path.join(OUT, 'raw');
const KEEP = ['discoveredVia', 'inSitemap', 'restType', 'fetchedAt', 'fetchedWith'];
let n = 0;
for (const f of fs.readdirSync(PAGES).filter((f) => f.endsWith('.json'))) {
  const old = readJson(path.join(PAGES, f));
  if (!old || old.pageType === 'redirect') continue;
  const raw = path.join(RAW, f.replace(/\.json$/, '.rendered.html.gz'));
  if (!fs.existsSync(raw)) continue;
  const rec = extractPage({
    url: old.url, finalUrl: old.finalUrl, status: old.status, html: zlib.gunzipSync(fs.readFileSync(raw)).toString(),
    redirectChain: old.redirectChain, sitemapInfo: old.sitemap, fetchedWith: old.fetchedWith,
  });
  for (const k of KEEP) rec[k] = old[k];
  rec.reextractedAt = new Date().toISOString();
  writeJson(path.join(PAGES, f), rec);
  n++;
}
log(`re-extracted ${n} pages`);
