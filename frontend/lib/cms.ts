/**
 * Server-side client for the Laravel CMS API (/api/v1). Browsers never call these endpoints:
 * the Next.js server fetches content and caches it until the CMS revalidates a tag.
 * In Docker the API is reached through nginx (CMS_API_URL=http://nginx/api/v1).
 */
export const CMS_BASE = (process.env.CMS_API_URL ?? 'http://silverwebbuzz.test:8090/api/v1').replace(/\/$/, '');

export class CmsError extends Error {}

/** GET a CMS endpoint. Returns null on 404; throws on any other failure (so errors are never cached as "missing"). */
export async function cmsGet<T>(endpoint: string, params?: Record<string, string>): Promise<T | null> {
  const url = new URL(`${CMS_BASE}/${endpoint}`);
  for (const [k, v] of Object.entries(params ?? {})) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new CmsError(`CMS ${endpoint} answered ${res.status}`);
  const body = (await res.json()) as { data: T };
  return body.data;
}
