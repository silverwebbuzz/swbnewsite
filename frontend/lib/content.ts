import { cacheLife, cacheTag } from 'next/cache';
import { cmsGet } from '@/lib/cms';
import type { ContentType, Page } from '@/lib/types';

/**
 * Content access. Each page is cached with its own tag; when an editor saves it in /swbadmin,
 * Laravel calls POST /revalidate and only that page (plus the path list) is rebuilt.
 */
export async function getPage(path: string): Promise<Page | null> {
  'use cache';
  const p = normalizePath(path);
  cacheTag('pages', `page:${p}`);
  cacheLife('max');
  return cmsGet<Page>('content', { path: p });
}

/** Draft preview: never cached. The token is issued by the admin's Preview button. */
export async function getPreviewPage(path: string, token: string): Promise<Page | null> {
  return cmsGet<Page>('content', { path: normalizePath(path), preview: token });
}

export type PathEntry = { path: string; type: ContentType };

/** Content types that have a template in this app (components/templates/ContentView.tsx). */
export const RENDERED_TYPES = new Set<PathEntry['type']>(['page', 'post', 'caseStudy', 'question', 'archive']);

/** /blogs/page/3/ → 3; null for any other path (page 1 is the list's own URL). */
export function listPageNumber(path: string): number | null {
  const m = /\/page\/(\d{1,4})\/$/.exec(path);
  return m && Number(m[1]) >= 2 ? Number(m[1]) : null;
}

export async function listPagePaths(): Promise<string[]> {
  'use cache';
  cacheTag('paths');
  cacheLife('max');
  const entries = (await cmsGet<PathEntry[]>('paths')) ?? [];
  return entries.filter((e) => RENDERED_TYPES.has(e.type)).map((e) => e.path);
}

export type SitemapEntry = PathEntry & {
  title: string;
  description: string;
  lastModified: string | null;
  /** Page kind (service, uae, hire, legal, page); null for other types. */
  kind?: string | null;
  /** Site-relative image URLs for the image sitemap. */
  images?: string[];
};

export async function listSitemapEntries(): Promise<SitemapEntry[]> {
  'use cache';
  cacheTag('sitemap');
  cacheLife('max');
  const entries = (await cmsGet<SitemapEntry[]>('sitemap')) ?? [];
  return entries.filter((e) => RENDERED_TYPES.has(e.type));
}

/** Site URLs always end in a slash (matches the old WordPress URLs, so rankings carry over). */
export function normalizePath(path: string): string {
  const p = ('/' + path.replace(/^\/+/, '')).replace(/\/+$/, '');
  return p === '' ? '/' : `${p}/`;
}
