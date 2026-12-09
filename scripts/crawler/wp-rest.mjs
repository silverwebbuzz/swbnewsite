// Dump every public WordPress REST collection to output/wp-rest/<type>.json.
// This is the lossless source for raw content, dates, author ids, terms and Yoast fields,
// complementing the rendered-HTML crawl. Read-only, 1 s between requests.
import path from 'node:path';
import { OUT, SITE, politeFetch, sleep, writeJson, log, DELAY_MS } from './lib.mjs';

const DIR = path.join(OUT, 'wp-rest');

async function getJson(url) {
  await sleep(DELAY_MS);
  const res = await politeFetch(url);
  const body = res.ok ? await res.json() : null;
  return { status: res.status, headers: res.headers, body };
}

async function dumpCollection(restBase, extra = '') {
  const items = [];
  let page = 1;
  let totalPages = 1;
  do {
    const url = `${SITE}/wp-json/wp/v2/${restBase}?per_page=100&page=${page}${extra}`;
    const { status, headers, body } = await getJson(url);
    if (status !== 200 || !Array.isArray(body)) {
      log(`  ${restBase}: HTTP ${status} on page ${page}`);
      return { restBase, status, items };
    }
    totalPages = Number(headers.get('x-wp-totalpages') || 1);
    items.push(...body);
    page++;
  } while (page <= totalPages);
  return { restBase, status: 200, items };
}

const summary = { fetchedAt: new Date().toISOString(), collections: {} };

const { body: types } = await getJson(`${SITE}/wp-json/wp/v2/types`);
const { body: taxes } = await getJson(`${SITE}/wp-json/wp/v2/taxonomies`);
writeJson(path.join(DIR, '_types.json'), types);
writeJson(path.join(DIR, '_taxonomies.json'), taxes);

// Content types worth keeping (skip editor internals: templates, global styles, fonts, nav items).
const SKIP = new Set(['nav_menu_item', 'wp_block', 'wp_template', 'wp_template_part', 'wp_global_styles',
  'wp_navigation', 'wp_font_family', 'wp_font_face', 'web-story-font']);
const bases = Object.entries(types)
  .filter(([k]) => !SKIP.has(k))
  .map(([, v]) => v.rest_base);
const taxBases = Object.values(taxes).map((t) => t.rest_base);

for (const b of [...bases, ...taxBases]) {
  log(`REST ${b} …`);
  const r = await dumpCollection(b, b === 'media' ? '' : '');
  summary.collections[b] = { status: r.status, count: r.items.length };
  if (r.items.length) writeJson(path.join(DIR, `${b.replace(/[^a-z0-9_-]/gi, '_')}.json`), r.items);
  log(`  ${b}: ${r.items.length} items (HTTP ${r.status})`);
}

writeJson(path.join(DIR, '_summary.json'), summary);
log('REST dump done', summary.collections);
