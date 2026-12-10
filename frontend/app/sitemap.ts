import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/config';
import { listSitemapEntries } from '@/lib/content';

/** sitemap.xml from the CMS: published, indexable pages only (noindex and hidden pages are left out). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await listSitemapEntries();
  return entries.map((e) => ({
    url: `${SITE_URL}${e.path}`,
    lastModified: e.lastModified ?? undefined,
  }));
}
