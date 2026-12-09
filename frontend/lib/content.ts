import { cacheLife, cacheTag } from 'next/cache';
import type { Page } from '@/lib/types';
import { samplePages } from '@/lib/sample/pages';

/**
 * Content access. Phase 2 reads the sample pages; Phase 3 swaps the body for a fetch to the
 * Laravel API (`GET /api/pages?path=…`). Cached with a per-page tag so the CMS can revalidate
 * a single page on publish (POST /api/revalidate → revalidateTag(`page:${path}`)).
 */
export async function getPage(path: string): Promise<Page | null> {
  'use cache';
  cacheTag('pages', `page:${path}`);
  cacheLife('max');
  return samplePages[normalizePath(path)] ?? null;
}

export async function listPagePaths(): Promise<string[]> {
  'use cache';
  cacheTag('pages');
  cacheLife('max');
  return Object.keys(samplePages);
}

/** Site URLs always end in a slash (matches the old WordPress URLs, so rankings carry over). */
export function normalizePath(path: string): string {
  const p = ('/' + path.replace(/^\/+/, '')).replace(/\/+$/, '');
  return p === '' ? '/' : `${p}/`;
}
