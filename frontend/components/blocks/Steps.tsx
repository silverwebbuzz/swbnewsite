import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { StepsBlock } from '@/lib/types';

/**
 * "How it works": numbered cards that read as a journey. Each card opens with a large step number
 * and a rail running towards the next step; on wide screens the rail bridges the gap between cards.
 */
export function Steps({ id, data, settings, number }: StepsBlock & { number?: number }) {
  const tone = settings?.tone ?? 'muted';
  const dark = tone === 'dark';
  const headingId = `${id}-title`;
  // Five steps fit one row on wide screens, so the last one is not left alone.
  const perRow = data.steps.length === 5 ? 5 : data.steps.length !== 4 && data.steps.length % 3 === 0 ? 3 : 4;
  const cols = perRow === 5 ? 'lg:grid-cols-3 xl:grid-cols-5' : perRow === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4';
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} dark={dark} layout="split" />
      <ol className={cn('grid gap-5 sm:grid-cols-2', cols)}>
        {data.steps.map((step, i) => {
          const lastInRow = (i + 1) % perRow === 0 || i === data.steps.length - 1;
          return (
            <li
              key={step.title}
              className={cn(
                'group relative flex flex-col rounded-2xl border p-7 transition-[border-color,box-shadow] duration-200',
                dark
                  ? 'border-white/12 bg-white/[0.03] hover:border-white/25'
                  : cn('border-line hover:border-ink-200 hover:shadow-card', tone === 'light' ? 'bg-surface-muted' : 'bg-white'),
              )}
            >
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  className={cn(
                    'font-display text-[3.25rem] leading-none font-semibold tracking-[-0.04em] tabular-nums',
                    'bg-gradient-to-br bg-clip-text text-transparent',
                    dark ? 'from-white to-brand-300' : 'from-brand-700 to-brand-400',
                  )}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span aria-hidden className={cn('relative h-px flex-1', dark ? 'bg-white/15' : 'bg-line-strong')}>
                  <span className="absolute top-1/2 right-0 size-2 -translate-y-1/2 rounded-full bg-brand-500" />
                </span>
              </div>
              {/* Rail across the gap to the next card on wide screens. */}
              {!lastInRow ? (
                <span aria-hidden className={cn('absolute top-[3.35rem] -right-5 hidden h-px w-5', perRow === 5 && i === 2 ? 'xl:block' : 'lg:block', dark ? 'bg-white/15' : 'bg-line-strong')} />
              ) : null}
              <h3 className="mt-6 text-xl leading-snug font-semibold tracking-[-0.015em]">
                <span className="sr-only">Step {i + 1}: </span>
                {step.title}
              </h3>
              <p className={cn('mt-3 text-[0.9375rem]', dark ? 'text-ink-300' : 'text-ink-600')}>{step.text}</p>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
