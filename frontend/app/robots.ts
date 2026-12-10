import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/config';
import { getSite } from '@/lib/site';

/**
 * robots.txt. Bot lists are edited in /swbadmin → Settings (owner decision 2026-12-09,
 * docs/requirements.md §3: allow AI search and user-triggered fetchers, block AI training crawlers).
 * Any deployment without ROBOTS_ALLOW_INDEXING=true (staging, previews, local) blocks all crawling.
 */
const ALWAYS_PRIVATE = ['/swbadmin', '/api/', '/preview/', '/revalidate', '/search/'];

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (process.env.ROBOTS_ALLOW_INDEXING !== 'true') {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }

  const { settings } = await getSite();
  const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && v.trim() !== '').map((v) => v.trim()) : []);
  const blocked = list(settings.robotsAiBlocked);
  const allowed = list(settings.robotsAiAllowed);
  const disallow = [...ALWAYS_PRIVATE, ...list(settings.robotsDisallow)];

  return {
    rules: [
      ...(blocked.length ? [{ userAgent: blocked, disallow: '/' }] : []),
      ...(allowed.length ? [{ userAgent: allowed, allow: '/', disallow }] : []),
      { userAgent: '*', allow: '/', disallow },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
