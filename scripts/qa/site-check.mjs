// Whole-site launch check. Crawls every page in the sitemap and reports:
//   status codes, one <h1>, <title> and meta description present and unique, canonical = URL,
//   og:image present, JSON-LD parses, and every internal link and /media image resolves with
//   200 (no redirect hops, no 404/410).
// Usage: node qa/site-check.mjs https://www.silverwebbuzz.com
//   A server before DNS points at it (like curl --resolve), here the local rehearsal with a self-signed certificate:
//   RESOLVE=127.0.0.1 NODE_TLS_REJECT_UNAUTHORIZED=0 node qa/site-check.mjs https://www.silverwebbuzz.com:8543
import { request } from 'node:https';
import { request as httpRequest } from 'node:http';

const base = (process.argv[2] ?? 'http://silverwebbuzz.test:8090').replace(/\/$/, '');
const RESOLVE = process.env.RESOLVE;
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 6);
const problems = [];
const note = (kind, where, detail) => problems.push({ kind, where, detail });

async function get(path, method = 'GET') {
  if (RESOLVE) return getResolved(path, method);
  const res = await fetch(base + path, { method, redirect: 'manual', headers: { 'User-Agent': 'swb-site-check' } });
  return { status: res.status, location: res.headers.get('location'), body: method === 'GET' ? await res.text() : '' };
}

// Same as get(), but connects to the RESOLVE address while sending the real host name (Host and TLS SNI).
function getResolved(path, method) {
  const url = new URL(base + path);
  const send = url.protocol === 'https:' ? request : httpRequest;
  const lookup = (_host, options, done) => (options.all ? done(null, [{ address: RESOLVE, family: 4 }]) : done(null, RESOLVE, 4));
  return new Promise((resolve, reject) => {
    const req = send(url, { method, lookup, headers: { 'User-Agent': 'swb-site-check' } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location ?? null, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function pool(items, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await fn(queue.shift()); }));
}

const index = await get('/sitemap.xml');
const sitemapFiles = [...index.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const pages = [];
for (const file of sitemapFiles) {
  const xml = (await get(file)).body;
  for (const m of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)) pages.push(new URL(m[1]).pathname);
}
console.log(`${sitemapFiles.length} sitemap files, ${pages.length} pages`);

const titles = new Map();
const descriptions = new Map();
const links = new Set();
const images = new Set();
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

await pool(pages, async (path) => {
  const { status, body } = await get(path);
  if (status !== 200) return note('status', path, status);
  const h1 = (body.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) note('h1', path, `${h1} h1 elements`);
  const title = decode(body.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (!title) note('title', path, 'missing');
  else titles.set(title, [...(titles.get(title) ?? []), path]);
  const description = decode(body.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  if (!description) note('description', path, 'missing');
  else descriptions.set(description, [...(descriptions.get(description) ?? []), path]);
  const canonical = body.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (!canonical || new URL(canonical).pathname !== path) note('canonical', path, canonical ?? 'missing');
  if (!/<meta property="og:image" content="[^"]+"/.test(body)) note('og:image', path, 'missing');
  for (const m of body.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { note('json-ld', path, 'does not parse'); }
  }
  for (const m of body.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) links.add(m[1]);
  for (const m of body.matchAll(/(?:src|srcSet|srcset)="([^"]+)"/g)) {
    for (const part of m[1].split(',')) { const src = part.trim().split(' ')[0]; if (src.startsWith('/media/')) images.add(src); }
  }
});

for (const [title, where] of titles) if (where.length > 1) note('duplicate title', where.join(' '), title);
for (const [d, where] of descriptions) if (where.length > 1) note('duplicate description', where.join(' '), d.slice(0, 80));

const pageSet = new Set(pages);
const toCheck = [...links].filter((l) => !pageSet.has(l));
console.log(`${links.size} internal link targets (${toCheck.length} outside the sitemap), ${images.size} media files`);
await pool(toCheck, async (link) => {
  const { status, location } = await get(link, 'HEAD');
  if (status !== 200) note(status >= 300 && status < 400 ? 'link redirects' : 'broken link', link, location ? `${status} -> ${location}` : status);
});
await pool([...images], async (src) => {
  const { status } = await get(src, 'HEAD');
  if (status !== 200) note('broken image', src, status);
});

const byKind = Object.groupBy(problems, (p) => p.kind);
for (const [kind, list] of Object.entries(byKind)) {
  console.log(`\n${kind}: ${list.length}`);
  for (const p of list.slice(0, 12)) console.log(`  ${p.where}  ${p.detail}`);
}
console.log(problems.length ? `\n${problems.length} problem(s)` : '\nNo problems found.');
process.exitCode = problems.some((p) => !p.kind.startsWith('duplicate')) ? 1 : 0;
