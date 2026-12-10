import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import { getPage } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage('/');
  return page ? pageMetadata(page) : {};
}

export default async function HomePage() {
  const page = await getPage('/');
  if (!page) notFound();
  return <BlockRenderer blocks={page.blocks} path="/" />;
}
