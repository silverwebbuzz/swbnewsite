import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import { Container } from '@/components/ui/Section';
import { scrollableTables } from '@/lib/html';
import type { PageBlock } from '@/lib/types';

/**
 * Body of an article or case study: rich text runs as one readable column (no section chrome);
 * any other block (FAQ, gallery, call to action …) renders as its normal full-width section.
 */
export function ArticleBody({ blocks, path }: { blocks: PageBlock[]; path: string }) {
  return blocks.map((block) =>
    block.type === 'richText' ? (
      <Container key={block.id} className="pb-4">
        {block.data.title ? <h2 className="mx-auto mb-6 max-w-(--container-prose) text-h2">{block.data.title}</h2> : null}
        <div className="prose-swb mx-auto" dangerouslySetInnerHTML={{ __html: scrollableTables(block.data.html) }} />
      </Container>
    ) : (
      <BlockRenderer key={block.id} blocks={[block]} path={path} />
    ),
  );
}
