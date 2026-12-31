import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { StatsBlock } from '@/lib/types';

/** Key figures. "row" = big numbers in a band; "table" = label/value rows (portfolio "about" panel). */
export function Stats({ id, data, settings, number }: StatsBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const dark = tone === 'dark';
  const headingId = `${id}-title`;
  const variant = data.variant ?? 'row';

  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={data.title ? headingId : undefined}>
      {data.title ? (
        <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} dark={dark} layout="split" />
      ) : null}
      {variant === 'row' ? (
        <dl className={cn('grid grid-cols-2 border-t lg:grid-cols-4', dark ? 'border-white/12' : 'border-line')}>
          {data.items.map((s, i) => (
            <div key={s.label} className={cn('flex flex-col-reverse justify-end py-8 pr-6', i % 2 === 1 && 'pl-6 sm:pl-8', i > 1 && 'border-t lg:border-t-0', i > 0 && 'lg:border-l lg:pl-8', dark ? 'border-white/12' : 'border-line')}>
              <dt className={cn('mt-3 text-sm', dark ? 'text-ink-300' : 'text-ink-500')}>{s.label}</dt>
              <dd className="font-display text-[clamp(2.5rem,2rem+2vw,3.5rem)] leading-none font-semibold tracking-[-0.035em]">{s.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <dl className={cn('divide-y border-y', dark ? 'divide-white/12 border-white/12' : 'divide-line border-line')}>
          {data.items.map((s) => (
            <div key={s.label} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
              <dt className="font-display text-xl font-semibold tracking-[-0.02em]">{s.value}</dt>
              <dd className={dark ? 'text-ink-300' : 'text-ink-600'}>{s.label}</dd>
            </div>
          ))}
        </dl>
      )}
    </Section>
  );
}
