import type { Metadata } from 'next';
import type { ImageRef, Page } from '@/lib/types';

/** Shared image for pages without their own share image or featured image (1200 × 630). */
export const DEFAULT_SHARE_IMAGE = { url: '/og-default.png', width: 1200, height: 630, alt: 'Silver WebBuzz: UAE business setup, visas, tax and IT services' };

/**
 * Page metadata: title, description, self-referencing canonical, robots, Open Graph and
 * Twitter card. The share image is the page's own, else its featured image, else the default.
 */
export function pageMetadata(page: Page): Metadata {
  const canonical = page.seo.canonical ?? page.path;
  const robots = page.seo.robots ?? { index: true, follow: true };
  const own: ImageRef | null | undefined = page.seo.ogImage ?? page.featuredImage;
  const image = own ? { url: own.src, width: own.width, height: own.height, alt: own.alt } : DEFAULT_SHARE_IMAGE;
  const isArticle = page.type === 'post' || page.type === 'question';
  return {
    title: page.seo.title,
    description: page.seo.description,
    alternates: { canonical },
    robots: { index: robots.index, follow: robots.follow, 'max-image-preview': 'large', 'max-snippet': -1 },
    openGraph: {
      siteName: 'Silver WebBuzz',
      locale: 'en_GB',
      title: page.seo.title,
      description: page.seo.description,
      url: canonical,
      type: isArticle ? 'article' : 'website',
      ...(isArticle && page.publishedAt ? { publishedTime: page.publishedAt, modifiedTime: page.updatedAt ?? undefined } : {}),
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: page.seo.title, description: page.seo.description, images: [image.url] },
  };
}
