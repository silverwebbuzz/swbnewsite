import { cmsGet } from '@/lib/cms';
import { listPageNumber, RENDERED_TYPES, type PathEntry } from '@/lib/content';

/** Routes that exist in the app itself rather than in the CMS. */
const APP_ROUTES = new Set<string>(['/', '/preview/']);

const TTL_MS = 60_000;
type PathCache = { paths: Set<string>; at: number };
const store = globalThis as typeof globalThis & { __swbPaths?: PathCache };

/** Called by POST /revalidate so a newly published page is known immediately. */
export function forgetKnownPaths() {
  store.__swbPaths = undefined;
}

/**
 * Is this a page we serve? Used by proxy.ts before rendering, so unknown URLs get a real 404.
 * The CMS path list is held in memory for a minute (and dropped on every publish), so the check
 * is a Set lookup that never loads page content. If the CMS is unreachable we let the request
 * through, so an outage shows an error page instead of 404s that search engines would act on.
 */
export async function isKnownPath(pathname: string): Promise<boolean> {
  let p = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (APP_ROUTES.has(p)) return true;
  // Later pages of a list (/blogs/page/2/) pass when the list exists; the page itself 404s past the last page.
  if (listPageNumber(p)) p = p.replace(/page\/\d+\/$/, '');
  const cached = store.__swbPaths;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.paths.has(p);
  try {
    const entries = (await cmsGet<PathEntry[]>('paths')) ?? [];
    const paths = new Set(entries.filter((e) => RENDERED_TYPES.has(e.type)).map((e) => e.path));
    store.__swbPaths = { paths, at: Date.now() };
    return paths.has(p);
  } catch {
    return true;
  }
}
