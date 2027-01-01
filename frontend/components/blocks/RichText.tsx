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
  if (data.image) {
    const words = data.html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    const long = words > 170;
    // Every other photo moves to the left, so a long page does not look like one repeated row.
    const photoFirst = Boolean(number && number % 2 === 0);
    return (
      <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
        {/* The photo sits beside the heading and text together, so short copy leaves no empty column. */}
        <div className={cn('grid gap-10 lg:gap-16', photoFirst ? 'lg:grid-cols-[1fr_1.25fr]' : 'lg:grid-cols-[1.25fr_1fr]', !long && 'lg:items-center')}>
          <div>
            <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} dark={tone === 'dark'} flush className="mb-7" />
            <div className="prose-swb" dangerouslySetInnerHTML={{ __html: scrollableTables(data.html) }} />
          </div>
          <CmsImage
            src={data.image.src}
            alt={data.image.alt}
            width={data.image.width}
            height={data.image.height}
            sizes="(min-width: 1024px) 540px, 100vw"
            className={cn(
              'w-full rounded-2xl border object-cover',
              // A wider, lower photo beside very short copy.
              words < 75 ? 'aspect-[16/10]' : 'aspect-[4/3]',
              long && 'lg:sticky lg:top-28 lg:self-start',
              photoFirst && 'lg:order-first',
              tone === 'dark' ? 'border-white/10 shadow-shot' : 'border-line shadow-card',
            )}
          />
        </div>
      </Section>
    );
  }
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
        <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} dark={tone === 'dark'} flush className="lg:sticky lg:top-28 lg:self-start" />
        <div className="prose-swb" dangerouslySetInnerHTML={{ __html: scrollableTables(data.html) }} />
      </div>
    </Section>
  );
}
