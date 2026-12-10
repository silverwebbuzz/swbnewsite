import Link from 'next/link';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { CmsImage } from '@/components/ui/CmsImage';
import { Container } from '@/components/ui/Section';
import { SITE_URL } from '@/lib/config';
import { formatDate } from '@/lib/format';
import type { AuthorProfile, Page } from '@/lib/types';
import { ArticleBody } from './ArticleBody';
import { RelatedAndCta } from './RelatedAndCta';

/** "About the author" box under the article. */
function AuthorBox({ author }: { author: AuthorProfile }) {
  return (
    <Container className="mt-14">
      <aside aria-labelledby="about-author" className="mx-auto flex max-w-(--container-prose) gap-5 rounded-xl border border-line bg-surface-muted p-6 sm:p-7">
        {author.photo ? (
          <CmsImage src={author.photo.src} alt="" width={72} height={72} sizes="72px" className="size-16 shrink-0 rounded-full object-cover sm:size-18" />
        ) : null}
        <div>
          <p id="about-author" className="text-xs font-semibold tracking-[0.12em] text-ink-500 uppercase">
            About the author
          </p>
          <p className="mt-2 text-lg font-semibold text-ink-850">{author.name}</p>
          {author.jobTitle ? <p className="text-sm text-ink-600">{author.jobTitle}</p> : null}
          <p className="mt-3 text-[0.9375rem] text-ink-700">{author.bio}</p>
          {author.links?.length ? (
            <ul className="mt-3 flex flex-wrap gap-4 text-sm">
              {author.links.map((link) => (
                <li key={link.url}>
                  <a href={link.url} rel="noopener me" target="_blank" className="font-medium text-brand-600 underline underline-offset-4">
                    {link.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </aside>
    </Container>
  );
}

/** Blog post (/blog/…) and Q&A answer (/qanda/…). */
export function ArticleTemplate({ page }: { page: Page }) {
  const isPost = page.type === 'post';
  const section = isPost ? { label: 'Blog', href: '/blogs/' } : { label: 'Q&A', href: '/qanda/' };
  const category = page.meta?.categories?.[0];
  const updated = page.updatedAt && page.publishedAt && page.updatedAt.slice(0, 10) > page.publishedAt.slice(0, 10) ? page.updatedAt : null;
  const author = page.meta?.author;

  return (
    <article>
      <header className="bg-surface pt-10 pb-10 md:pt-14 md:pb-14">
        <Container>
          <div className="mx-auto max-w-[52rem]">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, section, ...(category ? [{ label: category.name, href: category.path }] : []), { label: page.title }]} />
            {category ? (
              <p className="mt-8 text-eyebrow font-semibold text-brand-600 uppercase">
                <Link href={category.path} className="hover:underline">
                  {category.name}
                </Link>
              </p>
            ) : null}
            <h1 className={category ? 'mt-4 text-h2' : 'mt-8 text-h2'}>{page.title}</h1>
            {page.excerpt ? <p className="mt-6 text-lead text-ink-600">{page.excerpt}</p> : null}
            <p className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-5 text-sm text-ink-500">
              {author ? (
                <span className="flex items-center gap-2 font-medium text-ink-700">
                  {author.photo ? <CmsImage src={author.photo.src} alt="" width={28} height={28} sizes="28px" className="size-7 rounded-full object-cover" /> : null}
                  By {author.name}
                </span>
              ) : null}
              {author && page.publishedAt ? <span aria-hidden>·</span> : null}
              {page.publishedAt ? <time dateTime={page.publishedAt}>{formatDate(page.publishedAt)}</time> : null}
              {updated ? (
                <>
                  <span aria-hidden>·</span>
                  <span>
                    Updated <time dateTime={updated}>{formatDate(updated)}</time>
                  </span>
                </>
              ) : null}
              {page.meta?.readingMinutes ? (
                <>
                  <span aria-hidden>·</span>
                  <span>{page.meta.readingMinutes} min read</span>
                </>
              ) : null}
            </p>
          </div>
          {page.featuredImage ? (
            <CmsImage
              src={page.featuredImage.src}
              alt={page.featuredImage.alt}
              width={page.featuredImage.width}
              height={page.featuredImage.height}
              sizes="(min-width: 1024px) 1040px, 100vw"
              priority
              className="mx-auto mt-10 w-full max-w-[65rem] rounded-xl border border-line"
            />
          ) : null}
        </Container>
      </header>

      <div className="pb-10">
        <ArticleBody blocks={page.blocks} path={page.path} />
        {author?.bio ? <AuthorBox author={author} /> : null}
      </div>

      <RelatedAndCta id="article" title={isPost ? 'Keep reading' : 'More answers'} items={page.related} all={{ label: isPost ? 'All articles' : 'All Q&A', href: section.href }} />

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': isPost ? 'BlogPosting' : 'TechArticle',
          headline: page.title,
          description: page.seo.description,
          url: new URL(page.path, SITE_URL).toString(),
          mainEntityOfPage: new URL(page.path, SITE_URL).toString(),
          ...(page.publishedAt ? { datePublished: page.publishedAt } : {}),
          ...(page.updatedAt ? { dateModified: page.updatedAt } : {}),
          ...(page.featuredImage ? { image: new URL(page.featuredImage.src, SITE_URL).toString() } : {}),
          ...(category ? { articleSection: category.name } : {}),
          author: author
            ? {
                '@type': 'Person',
                name: author.name,
                ...(author.jobTitle ? { jobTitle: author.jobTitle } : {}),
                ...(author.photo ? { image: new URL(author.photo.src, SITE_URL).toString() } : {}),
                ...(author.links?.length ? { sameAs: author.links.map((l) => l.url) } : {}),
                worksFor: { '@type': 'Organization', name: 'Silver WebBuzz', url: SITE_URL },
              }
            : { '@type': 'Organization', name: 'Silver WebBuzz', url: SITE_URL },
          publisher: { '@type': 'Organization', name: 'Silver WebBuzz', url: SITE_URL, logo: { '@type': 'ImageObject', url: `${SITE_URL}/brand/swb-logo.svg` } },
        }}
      />
    </article>
  );
}
