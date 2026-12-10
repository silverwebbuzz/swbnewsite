import { CmsImage as Image } from '@/components/ui/CmsImage';
import { Section, SectionHeading } from '@/components/ui/Section';
import type { GalleryBlock } from '@/lib/types';

/** Image grid with optional captions. */
export function Gallery({ id, data, settings, number }: GalleryBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const headingId = data.title ? `${id}-title` : undefined;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      {data.title ? <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} /> : null}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5">
        {data.images.map((img) => (
          <li key={img.src}>
            <figure>
              <Image
                src={img.src}
                alt={img.alt}
                width={img.width}
                height={img.height}
                sizes="(min-width: 768px) 33vw, 50vw"
                className="aspect-[4/3] w-full rounded-xl border border-line object-cover object-top"
              />
              {img.caption ? <figcaption className="mt-2.5 text-sm text-ink-500">{img.caption}</figcaption> : null}
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
