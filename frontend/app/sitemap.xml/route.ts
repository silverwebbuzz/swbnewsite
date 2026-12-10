import { listSitemapEntries } from '@/lib/content';
import { newest, SITEMAP_GROUPS, sitemapIndex, xmlResponse } from '@/lib/sitemap';

/** /sitemap.xml: the sitemap index. Groups with no pages are left out. */
export async function GET() {
  const entries = await listSitemapEntries();
  const groups = SITEMAP_GROUPS.map((g) => ({ key: g.key, items: entries.filter(g.match) })).filter((g) => g.items.length > 0);
  return xmlResponse(sitemapIndex(groups.map((g) => ({ key: g.key, lastModified: newest(g.items) }))));
}
