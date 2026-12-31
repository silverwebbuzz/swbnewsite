import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { JsonLd } from '@/components/seo/JsonLd';
import type { FaqBlock } from '@/lib/types';

/**
 * FAQ accordion built on <details>/<summary>: keyboard and screen-reader support for free,
 * works without JavaScript, and the answers stay in the HTML for search and AI crawlers.
 * Emits FAQPage structured data for the same questions.
 */
export function Faq({ id, data, settings, number }: FaqBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor ?? 'faq'} labelledBy={headingId}>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} flush className="lg:sticky lg:top-28 lg:self-start" />
        <div className="divide-y divide-line border-y border-line">
          {data.items.map((item, i) => (
            <details key={item.question} className="group" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 text-left font-display text-lg font-semibold tracking-[-0.01em] text-ink-850 marker:hidden hover:text-brand-600 [&::-webkit-details-marker]:hidden">
                <h3 className="font-[inherit] text-[length:inherit]">{item.question}</h3>
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-line-strong transition-transform group-open:rotate-45 group-open:border-brand-600 group-open:text-brand-600">
                  <Icon name="plus" className="size-4" />
                </span>
              </summary>
              <div className="max-w-[44rem] pb-7 text-ink-600">
                <p className="whitespace-pre-line">{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: data.items.map((q) => ({
            '@type': 'Question',
            name: q.question,
            acceptedAnswer: { '@type': 'Answer', text: q.answer },
          })),
        }}
      />
    </Section>
  );
}
