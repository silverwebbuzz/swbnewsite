import { samplePages } from '@/lib/sample/pages';

/** Routes that exist in the app itself rather than in the CMS. */
const APP_ROUTES = new Set<string>(['/']);

/**
 * Is this a page we serve? Phase 2 checks the sample pages. Phase 3 replaces the lookup with the
 * CMS path list (GET /api/paths), held in memory for a short TTL and refreshed by the publish webhook,
 * so the check stays a fast Set lookup and never loads page content.
 */
export async function isKnownPath(pathname: string): Promise<boolean> {
  const p = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (APP_ROUTES.has(pathname) || APP_ROUTES.has(p)) return true;
  return p in samplePages;
}
