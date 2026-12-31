import { CmsImage } from '@/components/ui/CmsImage';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import { scrollableTables } from '@/lib/html';
import type { RichTextBlock } from '@/lib/types';

/**
 * Long-form copy from the CMS. The HTML is sanitised by Laravel (HTML Purifier allow-list) before
 * it is stored, so it is rendered as-is here.
 */
export function RichText({ id, data, settings, number }: RichTextBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const headingId = data.title ? `${id}-title` : undefined;
  // Without a heading (e.g. migrated pages) the text runs as one centred reading column.
  if (!data.title) {
    return (
      <Section tone={tone} id={settings?.anchor} tight="top">
        <div className="prose-swb mx-auto" dangerouslySetInnerHTML={{ __html: scrollableTables(data.html) }} />
      </Section>
    );
  }
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        {data.image ? (
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} dark={tone === 'dark'} flush className="mb-8" />
            <CmsImage
              src={data.image.src}
              alt={data.image.alt}
              width={data.image.width}
              height={data.image.height}
              sizes="(min-width: 1024px) 480px, 100vw"
              className={cn('aspect-[4/3] w-full rounded-2xl border object-cover', tone === 'dark' ? 'border-white/10 shadow-shot' : 'border-line shadow-card')}
            />
          </div>
        ) : (
          <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} flush className="lg:sticky lg:top-28 lg:self-start" />
        )}
        <div className="prose-swb" dangerouslySetInnerHTML={{ __html: scrollableTables(data.html) }} />
      </div>
    </Section>
  );
}
