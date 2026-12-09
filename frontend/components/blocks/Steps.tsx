import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { StepsBlock } from '@/lib/types';

/** "How it works": numbered steps on a hairline rail. */
export function Steps({ id, data, settings, number }: StepsBlock & { number?: number }) {
  const tone = settings?.tone ?? 'muted';
  const dark = tone === 'dark';
  const headingId = `${id}-title`;
  const cols = data.steps.length === 4 ? 'lg:grid-cols-4' : data.steps.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4';
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} dark={dark} layout="split" />
      <ol className={cn('grid gap-x-8 gap-y-10 sm:grid-cols-2', cols)}>
        {data.steps.map((step, i) => (
          <li key={step.title} className={cn('relative border-t-2 pt-7', dark ? 'border-white/15' : 'border-line-strong')}>
            <span aria-hidden className="absolute -top-0.5 left-0 h-0.5 w-12 bg-brand-600" />
            <span className={cn('font-display text-sm font-semibold tabular-nums', dark ? 'text-brand-300' : 'text-brand-600')}>
              Step {String(i + 1).padStart(2, '0')}
            </span>
            <h3 className="mt-3 text-xl leading-snug font-semibold tracking-[-0.015em]">{step.title}</h3>
            <p className={cn('mt-3 text-[0.9375rem]', dark ? 'text-ink-300' : 'text-ink-600')}>{step.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
