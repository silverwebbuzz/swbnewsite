import { CardGrid } from '@/components/blocks/ContentList';
import { CtaBanner } from '@/components/blocks/CtaBanner';
import { Section } from '@/components/ui/Section';
import { ArrowLink } from '@/components/ui/Button';
import { getSite } from '@/lib/site';
import type { ContentCard } from '@/lib/types';

/** Closing part of every article: related items, then the site's main call to action. */
export async function RelatedAndCta({ id, title, items, all }: { id: string; title: string; items?: ContentCard[]; all: { label: string; href: string } }) {
  const { settings } = await getSite();
  return (
    <>
      {items?.length ? (
        <Section tone="muted" labelledBy={`${id}-related`}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <h2 id={`${id}-related`} className="text-h2">
              {title}
            </h2>
            <ArrowLink href={all.href}>{all.label}</ArrowLink>
          </div>
          <CardGrid items={items} />
        </Section>
      ) : null}
      <CtaBanner
        id={`${id}-cta`}
        type="ctaBanner"
        data={{
          title: 'Planning a project or a company setup?',
          text: 'Tell us what you have in mind. We reply within one working day with clear next steps.',
          ctas: [settings.primaryCta],
        }}
      />
    </>
  );
}
