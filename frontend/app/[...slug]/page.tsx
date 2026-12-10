import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentView } from '@/components/templates/ContentView';
import { getPage, listPageNumber, listPagePaths, normalizePath } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

/**
 * Every CMS page except the home page. Known paths are prerendered at build time; new pages
 * published later render on first request and are then cached until the CMS revalidates them.
 * notFound() runs before anything streams, so unknown URLs get a real 404 status.
 * (Removed old URLs never reach this route: nginx answers them with 410.)
 */
// The whole page depends on the URL, so there is no shared shell worth streaming first:
// each link prefetches its own (cached) page instead. Keeps notFound() ahead of any streaming.
export const instant = false;

export async function generateStaticParams() {
  const paths = await listPagePaths();
  return paths.filter((p) => p !== '/').map((p) => ({ slug: p.split('/').filter(Boolean) }));
}

export async function generateMetadata({ params }: PageProps<'/[...slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const path = normalizePath(slug.join('/'));
  const page = await getPage(path);
  if (!page) return {};
  // /blogs/page/2/ etc.: own canonical and a numbered title, so each page of a list is distinct.
  const listPage = listPageNumber(path);
  return listPage ? pageMetadata({ ...page, path, seo: { ...page.seo, title: `${page.seo.title}, page ${listPage}`, canonical: path } }) : pageMetadata(page);
}

export default async function CmsPage({ params }: PageProps<'/[...slug]'>) {
  const { slug } = await params;
  const path = normalizePath(slug.join('/'));
  const page = await getPage(path);
  if (!page) notFound();
  return <ContentView page={page} path={page.path} />;
}
