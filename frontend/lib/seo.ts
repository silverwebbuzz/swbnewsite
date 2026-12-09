import type { Metadata } from 'next';
import type { Page } from '@/lib/types';

/** Page metadata: title, description, self-referencing canonical, robots and Open Graph. */
export function pageMetadata(page: Page): Metadata {
  const canonical = page.seo.canonical ?? page.path;
  const robots = page.seo.robots ?? { index: true, follow: true };
  return {
    title: page.seo.title,
    description: page.seo.description,
    alternates: { canonical },
    robots: { index: robots.index, follow: robots.follow, 'max-image-preview': 'large', 'max-snippet': -1 },
    openGraph: {
      title: page.seo.title,
      description: page.seo.description,
      url: canonical,
      ...(page.seo.ogImage ? { images: [{ url: page.seo.ogImage.src, width: page.seo.ogImage.width, height: page.seo.ogImage.height, alt: page.seo.ogImage.alt }] } : {}),
    },
  };
}
