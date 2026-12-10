import { listSitemapEntries } from '@/lib/content';
import { SITEMAP_GROUPS, urlSet, xmlResponse } from '@/lib/sitemap';

export function generateStaticParams() {
  return SITEMAP_GROUPS.map((g) => ({ file: `${g.key}.xml` }));
}

/** /sitemaps/<group>.xml: the pages of one content type, with lastmod and images. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const group = SITEMAP_GROUPS.find((g) => `${g.key}.xml` === file);
  if (!group) return new Response('Not found', { status: 404 });
  const entries = (await listSitemapEntries()).filter(group.match);
  return xmlResponse(urlSet(entries));
}
