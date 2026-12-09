import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { TestimonialsBlock } from '@/lib/types';

/** Client quotes as a card grid (no carousel: every quote is readable without interaction). */
export function Testimonials({ id, data, settings, number }: TestimonialsBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const dark = tone === 'dark';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} dark={dark} layout="split" />
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {data.items.map((t) => (
          <li key={t.name + t.quote.slice(0, 20)}>
            <figure className={cn('flex h-full flex-col rounded-xl border p-7', dark ? 'border-white/12 bg-white/[0.03]' : 'border-line bg-white')}>
              {t.rating ? (
                <div className="mb-5 flex gap-0.5 text-logo-orange" role="img" aria-label={`Rated ${t.rating} out of 5`}>
                  {Array.from({ length: t.rating }, (_, i) => (
                    <Icon key={i} name="star" className="size-4" />
                  ))}
                </div>
              ) : null}
              <blockquote className={cn('flex-1 text-[1.0625rem] leading-relaxed', dark ? 'text-ink-100' : 'text-ink-850')}>
                <p>“{t.quote}”</p>
              </blockquote>
              <figcaption className={cn('mt-6 border-t pt-5 text-sm', dark ? 'border-white/12' : 'border-line')}>
                <span className="block font-semibold">{t.name}</span>
                {t.role || t.company ? (
                  <span className={dark ? 'text-ink-300' : 'text-ink-500'}>{[t.role, t.company].filter(Boolean).join(', ')}</span>
                ) : null}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
