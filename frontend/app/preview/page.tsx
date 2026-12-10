import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import { Container } from '@/components/ui/Section';
import { getPreviewPage } from '@/lib/content';

/**
 * Draft preview opened from the admin's "Preview" button: /preview/?path=/x/&token=…
 * Never cached, never indexed. The token is signed by Laravel and expires after an hour.
 */
export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } };

export default function PreviewPage({ searchParams }: PageProps<'/preview'>) {
  return (
    <Suspense fallback={<Container className="py-24">Loading preview…</Container>}>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function Preview({ searchParams }: Pick<PageProps<'/preview'>, 'searchParams'>) {
  const { path, token } = await searchParams;
  const page = typeof path === 'string' && typeof token === 'string' ? await getPreviewPage(path, token) : null;
  if (!page) {
    return <Container className="py-24">This preview link is invalid or has expired. Open the preview again from the admin.</Container>;
  }
  return (
    <>
      <p role="status" className="bg-amber-100 py-2 text-center text-sm font-medium text-amber-900">
        Preview of {page.path}. Unpublished changes are shown; visitors don’t see this page.
      </p>
      <BlockRenderer blocks={page.blocks} />
    </>
  );
}
