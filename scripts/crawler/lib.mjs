// Shared helpers for the silverwebbuzz.com crawler.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = path.join(ROOT, 'output');
export const SITE = 'https://www.silverwebbuzz.com';
export const HOSTS = new Set(['www.silverwebbuzz.com', 'silverwebbuzz.com']);
export const UA = 'Mozilla/5.0 (compatible; SWB-SiteAudit/1.0; site-owner migration crawl)';
export const DELAY_MS = 1000;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
  return p;
}

export function writeJson(file, data) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export const sha1 = (s) => crypto.createHash('sha1').update(s).digest('hex');

/** Polite fetch: fixed UA, single retry on network error / 5xx / 429. */
export async function politeFetch(url, opts = {}) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        ...opts,
        headers: { 'user-agent': UA, ...(opts.headers || {}) },
        signal: AbortSignal.timeout(opts.timeout || 60000),
      });
      if ((res.status >= 500 || res.status === 429) && attempt < 2) {
        await sleep(5000 * (attempt + 1));
        continue;
      }
      return res;
    } catch (e) {
      lastErr = e;
      await sleep(3000 * (attempt + 1));
    }
  }
  throw lastErr;
}

/** Canonical form used as the crawl key: https, www host, no hash, sorted query. */
export function normalizeUrl(raw, base = SITE) {
  let u;
  try {
    u = new URL(raw, base);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  u.hash = '';
  if (HOSTS.has(u.hostname)) {
    u.protocol = 'https:';
    u.hostname = 'www.silverwebbuzz.com';
    u.port = '';
  }
  u.searchParams.sort();
  return u.toString();
}

export const isInternal = (url) => {
  try {
    return HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
};

const FILE_EXT = /\.(jpe?g|png|gif|webp|avif|svg|ico|bmp|tiff?|pdf|docx?|xlsx?|pptx?|csv|zip|rar|7z|mp4|webm|mov|mp3|wav|ogg|woff2?|ttf|otf|eot|css|js|json|xml|txt)$/i;
export const isFileUrl = (url) => {
  try {
    return FILE_EXT.test(new URL(url).pathname);
  } catch {
    return false;
  }
};

/** Path-only slug, e.g. "/services/laravel-development/" -> "services/laravel-development". Home -> "home". */
export function slugOf(url) {
  const p = new URL(url).pathname.replace(/^\/+|\/+$/g, '');
  return p || 'home';
}

/** Filesystem-safe filename for a page URL (query kept as a hashed suffix). */
export function pageFileName(url) {
  const u = new URL(url);
  let base = slugOf(url).replace(/[^a-zA-Z0-9._-]+/g, '__');
  if (base.length > 150) base = base.slice(0, 150) + '-' + sha1(base).slice(0, 8);
  if (u.search) base += '--q-' + sha1(u.search).slice(0, 10);
  // Keep variants distinct on case-insensitive filesystems (macOS) and for slash-less paths.
  if (/[A-Z]/.test(u.pathname)) base += '--case-' + sha1(u.pathname).slice(0, 8);
  if (u.pathname !== '/' && !u.pathname.endsWith('/')) base += '--noslash';
  return base;
}

export function log(...a) {
  console.log(new Date().toISOString().slice(11, 19), ...a);
}
