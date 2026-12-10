import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_URL } from '@/lib/config';
import type { Page } from '@/lib/types';
import { ArticleTemplate } from './ArticleTemplate';
import { CaseStudyTemplate } from './CaseStudyTemplate';

/** Picks the template for a CMS record: pages and archives are pure blocks; articles have their own layout. */
export function ContentView({ page, path }: { page: Page; path?: string }) {
  switch (page.type) {
    case 'post':
    case 'question':
      return <ArticleTemplate page={page} />;
    case 'caseStudy':
      return <CaseStudyTemplate page={page} />;
    default:
      return (
        <>
          <BlockRenderer blocks={page.blocks} path={path ?? page.path} />
          {page.kind === 'service' || page.kind === 'uae' ? <ServiceJsonLd page={page} /> : null}
        </>
      );
  }
}

/** Service structured data for IT service and UAE service pages, provided by the Organization. */
function ServiceJsonLd({ page }: { page: Page }) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${SITE_URL}${page.path}#service`,
        name: page.title,
        description: page.seo.description,
        url: `${SITE_URL}${page.path}`,
        serviceType: page.kind === 'uae' ? 'Business setup advisory and referral' : 'IT and software development',
        provider: { '@id': `${SITE_URL}/#organization` },
        areaServed: page.kind === 'uae' ? { '@type': 'Country', name: 'United Arab Emirates' } : 'Worldwide',
      }}
    />
  );
}
