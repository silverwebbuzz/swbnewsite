import { BlockRenderer } from '@/components/blocks/BlockRenderer';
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
      return <BlockRenderer blocks={page.blocks} path={path ?? page.path} />;
  }
}
