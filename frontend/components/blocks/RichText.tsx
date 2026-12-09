import { Section, SectionHeading } from '@/components/ui/Section';
import type { RichTextBlock } from '@/lib/types';

/**
 * Long-form copy from the CMS. The HTML is sanitised by Laravel (HTML Purifier allow-list) before
 * it is stored, so it is rendered as-is here.
 */
export function RichText({ id, data, settings, number }: RichTextBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const headingId = data.title ? `${id}-title` : undefined;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        {data.title ? <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} className="lg:sticky lg:top-28 lg:self-start" /> : <div />}
        <div className="prose-swb" dangerouslySetInnerHTML={{ __html: data.html }} />
      </div>
    </Section>
  );
}
