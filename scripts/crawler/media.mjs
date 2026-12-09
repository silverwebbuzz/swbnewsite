// Download all media: every WordPress library original + every image/file referenced by a crawled page
// (resized variants, CSS backgrounds, OG images, favicons, linked PDFs/docs, off-site images).
// Writes output/media/<original path> and output/media/manifest.{json,csv}. Resumable.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { imageSize } from 'image-size';
import { OUT, DELAY_MS, sleep, ensureDir, writeJson, readJson, politeFetch, isInternal, log } from './lib.mjs';

const MEDIA = ensureDir(path.join(OUT, 'media'));
const MANIFEST = path.join(MEDIA, 'manifest.json');
const prev = new Map((readJson(MANIFEST, { items: [] }).items || []).map((i) => [i.url, i]));

/** old URL -> local path under output/media */
function localPathFor(url) {
  const u = new URL(url);
  let p = decodeURIComponent(u.pathname).replace(/^\/+/, '').replace(/[^\w.\-/@]+/g, '_');
  if (!p || p.endsWith('/')) p += 'index';
  if (u.search) {
    const h = crypto.createHash('sha1').update(u.search).digest('hex').slice(0, 10);
    const ext = path.extname(p);
    p = ext ? p.slice(0, -ext.length) + `--q${h}${ext}` : `${p}--q${h}`;
  }
  return isInternal(url) ? p : path.join('_external', u.hostname, p);
}

const items = new Map(); // url -> entry
const add = (raw, source, extra = {}) => {
  if (!raw || raw.startsWith('data:')) return;
  let url;
  try { url = new URL(raw).toString(); } catch { return; }
  if (!/^https?:/.test(url)) return;
  const e = items.get(url) || { url, sources: new Set(), ...extra };
  e.sources.add(source);
  Object.assign(e, Object.fromEntries(Object.entries(extra).filter(([, v]) => v != null)));
  items.set(url, e);
};

// 1) Media library originals (+ the size variants WordPress generated, recorded but only downloaded if referenced).
const lib = readJson(path.join(OUT, 'wp-rest', 'media.json'), []);
const variantOf = new Map();
for (const m of lib) {
  add(m.source_url, 'library', {
    libraryId: m.id, alt: m.alt_text ?? null, title: m.title?.rendered ?? null,
    caption: m.caption?.rendered?.replace(/<[^>]+>/g, '').trim() || null, mimeType: m.mime_type,
    libraryWidth: m.media_details?.width ?? null, libraryHeight: m.media_details?.height ?? null,
    uploadedAt: m.date_gmt, attachedTo: m.post ?? null,
  });
  for (const s of Object.values(m.media_details?.sizes || {})) if (s.source_url !== m.source_url) variantOf.set(s.source_url, m.source_url);
}

// 2) Everything referenced by crawled pages.
const pagesDir = path.join(OUT, 'pages');
for (const f of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.json'))) {
  const p = readJson(path.join(pagesDir, f));
  if (!p || p.pageType === 'redirect') continue;
  for (const i of p.images || []) {
    add(i.src, `page:${p.url}`);
    if (i.largestSrcset) add(i.largestSrcset, `page:${p.url}`);
  }
  for (const l of [...(p.links?.internal || []), ...(p.links?.external || [])]) if (l.isFile && /\.(jpe?g|png|gif|webp|avif|svg|ico|pdf|docx?|xlsx?|pptx?|csv|zip|mp4|webm|mp3)$/i.test(new URL(l.href).pathname)) add(l.href, `link:${p.url}`);
  for (const k of ['og:image', 'og:image:secure_url']) for (const v of [].concat(p.openGraph?.[k] || [])) add(v, `og:${p.url}`);
  if (p.twitter?.['twitter:image']) add(p.twitter['twitter:image'], `twitter:${p.url}`);
  for (const fav of p.favicons || []) add(fav.href, 'favicon');
}
const g = readJson(path.join(OUT, 'global', 'globals.json'), {});
if (g.logo?.header?.src) add(g.logo.header.src, 'logo:header');
if (g.logo?.footer?.src) add(g.logo.footer.src, 'logo:footer');

log(`media to fetch: ${items.size} (library ${lib.length})`);

const out = [];
let n = 0;
let lastHostWasOwn = false;
for (const e of items.values()) {
  n++;
  const local = localPathFor(e.url);
  const abs = path.join(MEDIA, local);
  const old = prev.get(e.url);
  const rec = {
    ...e, sources: [...e.sources], localPath: `media/${local}`,
    variantOfOriginal: variantOf.get(e.url) || null,
  };
  if (old?.ok && fs.existsSync(abs)) {
    out.push({ ...old, ...rec, ok: true, status: old.status, bytes: old.bytes, sha256: old.sha256, contentType: old.contentType, width: old.width, height: old.height });
    continue;
  }
  const own = isInternal(e.url);
  await sleep(own || lastHostWasOwn ? DELAY_MS : 300);
  lastHostWasOwn = own;
  try {
    const res = await politeFetch(e.url, { timeout: 120000 });
    rec.status = res.status;
    rec.contentType = res.headers.get('content-type');
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      ensureDir(path.dirname(abs));
      fs.writeFileSync(abs, buf);
      rec.ok = true;
      rec.bytes = buf.length;
      rec.sha256 = crypto.createHash('sha256').update(buf).digest('hex');
      try {
        const d = imageSize(buf);
        rec.width = d.width ?? null;
        rec.height = d.height ?? null;
      } catch { /* not an image */ }
    } else rec.ok = false;
  } catch (err) {
    rec.ok = false;
    rec.error = String(err.message || err);
  }
  out.push(rec);
  if (n % 100 === 0) {
    log(`[${n}/${items.size}] ok=${out.filter((o) => o.ok).length}`);
    writeJson(MANIFEST, { generatedAt: new Date().toISOString(), items: out });
  }
}

// Keep files merged from the owner's uploads backup (not reachable over HTTP, so never re-fetched here).
for (const old of prev.values()) {
  if (!items.has(old.url) && old.sources?.some((s) => s.startsWith('backup:'))) out.push(old);
}

writeJson(MANIFEST, { generatedAt: new Date().toISOString(), total: out.length, ok: out.filter((o) => o.ok).length, items: out });
const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
fs.writeFileSync(path.join(MEDIA, 'manifest.csv'),
  ['old_url,local_path,status,bytes,content_type,width,height,alt,library_id,variant_of,sources'].concat(
    out.map((o) => [o.url, o.localPath, o.status, o.bytes, o.contentType, o.width, o.height, o.alt, o.libraryId, o.variantOfOriginal, o.sources.slice(0, 5).join(' | ')].map(csvEsc).join(','))).join('\n'));
log(`media done: ${out.filter((o) => o.ok).length}/${out.length} ok, ${out.filter((o) => !o.ok).length} failed`);
