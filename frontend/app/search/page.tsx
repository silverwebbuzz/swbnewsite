import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ContentCardItem } from '@/components/blocks/ContentList';
import { SearchForm } from '@/components/ui/SearchForm';
import { Container } from '@/components/ui/Section';
import { cmsGet } from '@/lib/cms';
import type { ContentCard } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Search | Silver WebBuzz',
  robots: { index: false, follow: true },
  alternates: { canonical: '/search/' },
};

/** Site search (noindex). Results come from the CMS on every request. */
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section className="bg-surface-muted py-(--spacing-section)">
      <Container>
        <h1 className="text-h2">Search</h1>
        <Suspense fallback={<SearchForm className="mt-8 max-w-2xl" />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </Container>
    </section>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) ?? '';
  const results = q.length >= 2 ? ((await cmsGet<ContentCard[]>('search', { q }).catch(() => null)) ?? []) : null;
  return (
    <>
      <SearchForm defaultValue={q} className="mt-8 max-w-2xl" />
      {results === null ? null : (
        <div className="mt-12">
          <p className="text-ink-600" role="status">
            {results.length ? `${results.length} result${results.length === 1 ? '' : 's'} for “${q}”` : `No results for “${q}”. Try other words, or contact us.`}
          </p>
          {results.length ? (
            <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {results.map((item) => (
                <li key={item.href} className="flex">
                  <ContentCardItem item={item} as="h2" />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </>
  );
}
