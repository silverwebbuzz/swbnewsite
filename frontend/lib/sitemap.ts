import { SITE_URL } from '@/lib/config';
import type { SitemapEntry } from '@/lib/content';

/**
 * Sitemap index split by content type (docs/requirements.md §3). Each file is served at
 * /sitemaps/<key>.xml and lists its pages with lastmod and their images.
 */
export const SITEMAP_GROUPS: { key: string; match: (e: SitemapEntry) => boolean }[] = [
  { key: 'pages', match: (e) => e.type === 'page' && (e.kind === 'page' || e.kind === 'legal' || !e.kind) },
  { key: 'uae', match: (e) => e.type === 'page' && e.kind === 'uae' },
  { key: 'services', match: (e) => e.type === 'page' && (e.kind === 'service' || e.kind === 'hire') },
  { key: 'blog', match: (e) => e.type === 'post' },
  { key: 'case-studies', match: (e) => e.type === 'caseStudy' },
  { key: 'qanda', match: (e) => e.type === 'question' },
  { key: 'categories', match: (e) => e.type === 'archive' },
];

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function xmlResponse(body: string): Response {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

export function sitemapIndex(groups: { key: string; lastModified?: string | null }[]): string {
  const items = groups.map(
    (g) => `  <sitemap>\n    <loc>${SITE_URL}/sitemaps/${g.key}.xml</loc>${g.lastModified ? `\n    <lastmod>${g.lastModified}</lastmod>` : ''}\n  </sitemap>`,
  );
  return `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</sitemapindex>\n`;
}

export function urlSet(entries: SitemapEntry[]): string {
  const items = entries.map((e) => {
    const images = (e.images ?? []).map((src) => `\n    <image:image><image:loc>${escape(SITE_URL + src)}</image:loc></image:image>`).join('');
    return `  <url>\n    <loc>${escape(SITE_URL + e.path)}</loc>${e.lastModified ? `\n    <lastmod>${e.lastModified}</lastmod>` : ''}${images}\n  </url>`;
  });
  return `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${items.join('\n')}\n</urlset>\n`;
}

export function newest(entries: SitemapEntry[]): string | null {
  return entries.reduce<string | null>((max, e) => (e.lastModified && (!max || e.lastModified > max) ? e.lastModified : max), null);
}
