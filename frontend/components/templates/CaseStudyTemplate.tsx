import Link from 'next/link';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { CmsImage } from '@/components/ui/CmsImage';
import { Container } from '@/components/ui/Section';
import { SITE_URL } from '@/lib/config';
import type { Page } from '@/lib/types';
import { ArticleBody } from './ArticleBody';
import { RelatedAndCta } from './RelatedAndCta';

/** Case study (/case-study/…): project facts up front, then the story, then the stack. */
export function CaseStudyTemplate({ page }: { page: Page }) {
  const meta = page.meta ?? {};
  const terms = [...(meta.categories ?? []), ...(meta.tags ?? [])];

  return (
    <article>
      <header className="bg-surface-muted pt-10 pb-12 md:pt-14 md:pb-16">
        <Container>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Case studies', href: '/case-study/' }, { label: page.title }]} />
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
            <div>
              {meta.industry ? <p className="text-eyebrow font-semibold text-brand-600 uppercase">{meta.industry}</p> : null}
              <h1 className="mt-4 text-h2">{page.title}</h1>
              {page.excerpt ? <p className="mt-6 text-lead text-ink-600">{page.excerpt}</p> : null}
              {meta.websiteUrl ? (
                <p className="mt-6">
                  <a href={meta.websiteUrl} className="font-medium text-brand-600 underline underline-offset-4" rel="noopener" target="_blank">
                    Visit the live site
                  </a>
                </p>
              ) : null}
            </div>
            {meta.facts?.length ? (
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
                {meta.facts.map((fact) => (
                  <div key={fact.label} className="bg-white p-4 xl:p-5">
                    <dt className="text-xs font-semibold tracking-[0.12em] text-ink-500 uppercase">{fact.label}</dt>
                    <dd className="mt-2 font-semibold text-ink-850">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
          {page.featuredImage ? (
            <CmsImage
              src={page.featuredImage.src}
              alt={page.featuredImage.alt}
              width={page.featuredImage.width}
              height={page.featuredImage.height}
              sizes="(min-width: 1280px) 1200px, 100vw"
              priority
              className="mt-12 w-full rounded-xl border border-line bg-white"
            />
          ) : null}
        </Container>
      </header>

      <div className="pt-12 pb-10 md:pt-16">
        <ArticleBody blocks={page.blocks} path={page.path} />
        {meta.technologies?.length || terms.length ? (
          <Container className="mt-10">
            <div className="mx-auto max-w-(--container-prose) border-t border-line pt-8">
              {meta.technologies?.length ? (
                <>
                  <h2 className="text-lg font-semibold">Technologies used</h2>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {meta.technologies.map((t) => (
                      <li key={t} className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm text-ink-700">
                        {t}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {terms.length ? (
                <p className="mt-6 text-sm text-ink-500">
                  More work in:{' '}
                  {terms.map((t, i) => (
                    <span key={t.path}>
                      {i > 0 ? ', ' : ''}
                      <Link href={t.path} className="font-medium text-brand-600 hover:underline">
                        {t.name}
                      </Link>
                    </span>
                  ))}
                </p>
              ) : null}
            </div>
          </Container>
        ) : null}
      </div>

      <RelatedAndCta id="case-study" title="More case studies" items={page.related} all={{ label: 'All case studies', href: '/case-study/' }} />

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: page.title,
          description: page.seo.description,
          url: new URL(page.path, SITE_URL).toString(),
          ...(page.publishedAt ? { datePublished: page.publishedAt } : {}),
          ...(page.updatedAt ? { dateModified: page.updatedAt } : {}),
          ...(page.featuredImage ? { image: new URL(page.featuredImage.src, SITE_URL).toString() } : {}),
          ...(meta.technologies?.length ? { keywords: meta.technologies.join(', ') } : {}),
          author: { '@type': 'Organization', name: 'Silver WebBuzz', url: SITE_URL },
          publisher: { '@type': 'Organization', name: 'Silver WebBuzz', url: SITE_URL },
        }}
      />
    </article>
  );
}
